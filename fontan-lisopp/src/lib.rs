//! `fontan-lisopp` — Lisopp S-expression parser/printer for the fontan internal bus.
//!
//! # Grammar (informally)
//! ```text
//! value     := atom | keyword | list | vector | map | tagged
//! atom      := [a-zA-Z0-9_!$%&*+\-./:<=>?@^~]+   (not starting with ':')
//! keyword   := ':' atom
//! list      := '(' value* ')'
//! vector    := '[' value* ']'
//! map       := '{' (value value)* '}'
//! tagged    := '#<' tag ' ' bytes '>'     -- tagged byte-string
//! tag       := atom
//! bytes     := '"' <hex-or-base64-payload> '"'
//! comment   := ';' .* '\n'
//! ```
//!
//! # Example
//! ```lisp
//! (event cap_transfer
//!   :from   #<pubkey "ed25519:aabbcc...">
//!   :to     #<pubkey "ed25519:ddeeff...">
//!   :cap    #<cid "bafk...">
//!   :policy #<cid "bafk...">)
//! ```
//!
//! # Wire integration
//! `fontan-lisopp` is the first building block of the *fontan* internal bus.
//! Once the `fontan-soulir` crate (SoulIR ↔ Lisopp isomorphism) and
//! `bifrost-fontan` (FFI layer over `io_uring` + `memfd`) are complete, this
//! parser replaces CBOR/Cap'n Proto on the agent↔kernel internal bus.

use thiserror::Error;

// ── Value ─────────────────────────────────────────────────────────────────────

/// A parsed Lisopp value.
#[derive(Debug, Clone, PartialEq)]
pub enum Value {
    /// Plain symbol: `foo`, `cap_transfer`, `_bar42`
    Atom(String),
    /// Keyword (starts with `:`): `:from`, `:type`
    Keyword(String),
    /// List: `(a b c)`
    List(Vec<Value>),
    /// Vector: `[a b c]`
    Vector(Vec<Value>),
    /// Map: `{:key val :key2 val2}`
    Map(Vec<(Value, Value)>),
    /// Tagged byte-string: `#<cid "aabb...">` — tag + raw bytes
    Tagged { tag: String, bytes: Vec<u8> },
    /// Integer literal: `42`, `-7`
    Int(i64),
    /// Unsigned 64-bit literal: `#<u64 12000>`  (emitted by printer only)
    Uint(u64),
    /// Float literal: `3.14`
    Float(f64),
}

impl Value {
    /// Return the atom string if this is an `Atom`, else None.
    pub fn as_atom(&self) -> Option<&str> {
        if let Value::Atom(s) = self { Some(s) } else { None }
    }

    /// Return the keyword name (without `:`) if this is a `Keyword`, else None.
    pub fn as_keyword(&self) -> Option<&str> {
        if let Value::Keyword(s) = self { Some(s) } else { None }
    }

    /// Return the list slice if this is a `List`, else None.
    pub fn as_list(&self) -> Option<&[Value]> {
        if let Value::List(v) = self { Some(v) } else { None }
    }

    /// Return the tagged bytes if this is a `Tagged` with the given tag, else None.
    pub fn tagged_bytes<'a>(&'a self, expected_tag: &str) -> Option<&'a [u8]> {
        if let Value::Tagged { tag, bytes } = self {
            if tag == expected_tag { return Some(bytes); }
        }
        None
    }
}

// ── ParseError ────────────────────────────────────────────────────────────────

#[derive(Debug, Error, PartialEq)]
pub enum ParseError {
    #[error("unexpected end of input")]
    UnexpectedEof,

    #[error("unexpected character {0:?} at position {1}")]
    UnexpectedChar(char, usize),

    #[error("unclosed delimiter '{0}'")]
    UnclosedDelimiter(char),

    #[error("odd number of map entries — maps require key/value pairs")]
    OddMapEntries,

    #[error("invalid integer literal: {0}")]
    BadInt(String),

    #[error("invalid tagged byte payload: {0}")]
    BadTaggedBytes(String),

    #[error("hex decode error: {0}")]
    HexDecode(String),
}

// ── parser ────────────────────────────────────────────────────────────────────

/// Parse a sequence of Lisopp values from `src`.
///
/// Returns all top-level values.  Comments (`;` to end of line) are skipped.
/// Returns `Err(ParseError)` on syntax errors.
pub fn parse(src: &str) -> Result<Vec<Value>, ParseError> {
    let mut p = Parser::new(src);
    let mut out = Vec::new();
    p.skip_ws();
    while p.pos < p.chars.len() {
        out.push(p.parse_value()?);
        p.skip_ws();
    }
    Ok(out)
}

/// Parse a single top-level value from `src`.  Trailing content is ignored.
pub fn parse_one(src: &str) -> Result<Value, ParseError> {
    let mut p = Parser::new(src);
    p.skip_ws();
    p.parse_value()
}

struct Parser<'a> {
    chars: Vec<char>,
    pos:   usize,
    _src:  &'a str,
}

impl<'a> Parser<'a> {
    fn new(src: &'a str) -> Self {
        Self { chars: src.chars().collect(), pos: 0, _src: src }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.pos).copied()
    }

    fn advance(&mut self) -> Option<char> {
        let c = self.chars.get(self.pos).copied();
        if c.is_some() { self.pos += 1; }
        c
    }

    fn skip_ws(&mut self) {
        while let Some(c) = self.peek() {
            if c == ';' {
                // line comment
                while let Some(cc) = self.advance() {
                    if cc == '\n' { break; }
                }
            } else if c.is_ascii_whitespace() {
                self.advance();
            } else {
                break;
            }
        }
    }

    fn parse_value(&mut self) -> Result<Value, ParseError> {
        self.skip_ws();
        match self.peek().ok_or(ParseError::UnexpectedEof)? {
            '(' => self.parse_list(),
            '[' => self.parse_vector(),
            '{' => self.parse_map(),
            '#' => self.parse_tagged_or_dispatch(),
            ':' => self.parse_keyword(),
            c if c == '-' || c.is_ascii_digit() => self.parse_number(),
            c if is_atom_start(c) => self.parse_atom_value(),
            c => Err(ParseError::UnexpectedChar(c, self.pos)),
        }
    }

    fn parse_list(&mut self) -> Result<Value, ParseError> {
        self.advance(); // '('
        let mut items = Vec::new();
        loop {
            self.skip_ws();
            match self.peek() {
                Some(')') => { self.advance(); break; }
                None => return Err(ParseError::UnclosedDelimiter('(')),
                _ => items.push(self.parse_value()?),
            }
        }
        Ok(Value::List(items))
    }

    fn parse_vector(&mut self) -> Result<Value, ParseError> {
        self.advance(); // '['
        let mut items = Vec::new();
        loop {
            self.skip_ws();
            match self.peek() {
                Some(']') => { self.advance(); break; }
                None => return Err(ParseError::UnclosedDelimiter('[')),
                _ => items.push(self.parse_value()?),
            }
        }
        Ok(Value::Vector(items))
    }

    fn parse_map(&mut self) -> Result<Value, ParseError> {
        self.advance(); // '{'
        let mut pairs: Vec<(Value, Value)> = Vec::new();
        loop {
            self.skip_ws();
            match self.peek() {
                Some('}') => { self.advance(); break; }
                None => return Err(ParseError::UnclosedDelimiter('{')),
                _ => {
                    let k = self.parse_value()?;
                    self.skip_ws();
                    if self.peek().is_none() {
                        return Err(ParseError::OddMapEntries);
                    }
                    let v = self.parse_value()?;
                    pairs.push((k, v));
                }
            }
        }
        Ok(Value::Map(pairs))
    }

    fn parse_tagged_or_dispatch(&mut self) -> Result<Value, ParseError> {
        self.advance(); // '#'
        match self.peek().ok_or(ParseError::UnexpectedEof)? {
            '<' => self.parse_tagged(),
            c => Err(ParseError::UnexpectedChar(c, self.pos)),
        }
    }

    /// Parse `#<tag "hex-payload">` → `Tagged { tag, bytes }`.
    ///
    /// The payload is hex-encoded (lowercase, no prefix).
    fn parse_tagged(&mut self) -> Result<Value, ParseError> {
        self.advance(); // '<'
        // Collect tag name
        let tag = self.collect_while(is_atom_char);
        if tag.is_empty() {
            return Err(ParseError::BadTaggedBytes("empty tag".into()));
        }
        self.skip_ws();
        // Expect '"' ... '"'
        if self.peek() != Some('"') {
            return Err(ParseError::UnexpectedChar(
                self.peek().unwrap_or('\0'), self.pos,
            ));
        }
        self.advance(); // '"'
        let payload = self.collect_while(|c| c != '"');
        if self.advance() != Some('"') {
            return Err(ParseError::UnclosedDelimiter('"'));
        }
        // Expect '>'
        if self.advance() != Some('>') {
            return Err(ParseError::BadTaggedBytes("missing closing '>'".into()));
        }
        // Strip optional scheme prefix like "ed25519:" or "bafk" etc.
        let hex_part = if let Some(colon_idx) = payload.find(':') {
            &payload[colon_idx + 1..]
        } else {
            payload.as_str()
        };
        let bytes = hex::decode(hex_part)
            .map_err(|e| ParseError::HexDecode(e.to_string()))?;
        Ok(Value::Tagged { tag, bytes })
    }

    fn parse_keyword(&mut self) -> Result<Value, ParseError> {
        self.advance(); // ':'
        let name = self.collect_while(is_atom_char);
        Ok(Value::Keyword(name))
    }

    fn parse_atom_value(&mut self) -> Result<Value, ParseError> {
        let s = self.collect_while(is_atom_char);
        Ok(Value::Atom(s))
    }

    fn parse_number(&mut self) -> Result<Value, ParseError> {
        let s = self.collect_while(|c| c.is_ascii_digit() || c == '-' || c == '.' || c == 'e' || c == 'E' || c == '+');
        if s.contains('.') || s.contains('e') || s.contains('E') {
            s.parse::<f64>()
                .map(Value::Float)
                .map_err(|_| ParseError::BadInt(s))
        } else {
            s.parse::<i64>()
                .map(Value::Int)
                .map_err(|_| ParseError::BadInt(s))
        }
    }

    fn collect_while(&mut self, pred: impl Fn(char) -> bool) -> String {
        let mut s = String::new();
        while let Some(c) = self.peek() {
            if pred(c) {
                s.push(c);
                self.advance();
            } else {
                break;
            }
        }
        s
    }
}

fn is_atom_start(c: char) -> bool {
    c.is_alphabetic() || "_!$%&*+\\-./:<=>?@^~".contains(c)
}

fn is_atom_char(c: char) -> bool {
    c.is_alphanumeric() || "_!$%&*+\\-./<=>?@^~".contains(c)
}

// ── printer ───────────────────────────────────────────────────────────────────

/// Print a `Value` to a Lisopp string.
pub fn to_string(v: &Value) -> String {
    let mut out = String::new();
    print_value(v, &mut out);
    out
}

fn print_value(v: &Value, out: &mut String) {
    match v {
        Value::Atom(s)    => out.push_str(s),
        Value::Keyword(s) => { out.push(':'); out.push_str(s); }
        Value::Int(n)     => out.push_str(&n.to_string()),
        Value::Uint(n)    => { out.push_str("#<u64 \""); out.push_str(&hex::encode(n.to_le_bytes())); out.push_str("\">"); }
        Value::Float(f)   => out.push_str(&f.to_string()),
        Value::Tagged { tag, bytes } => {
            out.push_str("#<");
            out.push_str(tag);
            out.push(' ');
            out.push('"');
            out.push_str(&hex::encode(bytes));
            out.push('"');
            out.push('>');
        }
        Value::List(items) => {
            out.push('(');
            for (i, item) in items.iter().enumerate() {
                if i > 0 { out.push(' '); }
                print_value(item, out);
            }
            out.push(')');
        }
        Value::Vector(items) => {
            out.push('[');
            for (i, item) in items.iter().enumerate() {
                if i > 0 { out.push(' '); }
                print_value(item, out);
            }
            out.push(']');
        }
        Value::Map(pairs) => {
            out.push('{');
            for (i, (k, v)) in pairs.iter().enumerate() {
                if i > 0 { out.push(' '); }
                print_value(k, out);
                out.push(' ');
                print_value(v, out);
            }
            out.push('}');
        }
    }
}

// ── Tests ─────────────────────────────────────────────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_simple_list() {
        let v = parse_one("(event cap_transfer)").unwrap();
        assert_eq!(
            v,
            Value::List(vec![
                Value::Atom("event".into()),
                Value::Atom("cap_transfer".into()),
            ])
        );
    }

    #[test]
    fn parse_keyword() {
        let v = parse_one(":from").unwrap();
        assert_eq!(v, Value::Keyword("from".into()));
    }

    #[test]
    fn parse_tagged_bytes() {
        // tagged hex payload
        let v = parse_one(r#"#<cid "deadbeef">"#).unwrap();
        assert_eq!(v, Value::Tagged {
            tag:   "cid".into(),
            bytes: vec![0xde, 0xad, 0xbe, 0xef],
        });
    }

    #[test]
    fn parse_tagged_with_scheme_prefix() {
        // "ed25519:aabb" — strip the scheme prefix before hex-decode
        let v = parse_one(r#"#<pubkey "ed25519:aabb">"#).unwrap();
        assert_eq!(v, Value::Tagged { tag: "pubkey".into(), bytes: vec![0xaa, 0xbb] });
    }

    #[test]
    fn parse_nested_event() {
        let src = r#"(event cap_transfer :from #<pubkey "ed25519:aabb"> :to #<pubkey "ed25519:ccdd">)"#;
        let v = parse_one(src).unwrap();
        let list = v.as_list().unwrap();
        assert_eq!(list[0], Value::Atom("event".into()));
        assert_eq!(list[1], Value::Atom("cap_transfer".into()));
        assert_eq!(list[2], Value::Keyword("from".into()));
        assert!(matches!(&list[3], Value::Tagged { tag, .. } if tag == "pubkey"));
    }

    #[test]
    fn parse_map() {
        let v = parse_one("{:a 1 :b 2}").unwrap();
        assert_eq!(v, Value::Map(vec![
            (Value::Keyword("a".into()), Value::Int(1)),
            (Value::Keyword("b".into()), Value::Int(2)),
        ]));
    }

    #[test]
    fn parse_integer() {
        assert_eq!(parse_one("42").unwrap(),  Value::Int(42));
        assert_eq!(parse_one("-7").unwrap(),  Value::Int(-7));
    }

    #[test]
    fn parse_comment_skipped() {
        let v = parse("; this is ignored\n(foo)").unwrap();
        assert_eq!(v.len(), 1);
        assert_eq!(v[0].as_list().unwrap()[0], Value::Atom("foo".into()));
    }

    #[test]
    fn printer_roundtrip_list() {
        let src = "(event cap_transfer)";
        let v   = parse_one(src).unwrap();
        let out = to_string(&v);
        assert_eq!(out, src);
    }

    #[test]
    fn printer_tagged_roundtrip() {
        let v   = Value::Tagged { tag: "cid".into(), bytes: vec![0xca, 0xfe] };
        let out = to_string(&v);
        assert_eq!(out, r#"#<cid "cafe">"#);
    }

    #[test]
    fn unclosed_list_error() {
        let err = parse_one("(foo bar").unwrap_err();
        assert_eq!(err, ParseError::UnclosedDelimiter('('));
    }

    #[test]
    fn parse_multiple_top_level() {
        let values = parse("foo :bar (baz)").unwrap();
        assert_eq!(values.len(), 3);
    }
}

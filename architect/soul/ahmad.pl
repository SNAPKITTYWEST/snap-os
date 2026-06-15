% Ahmad Ali Parr — sovereign architect soul rules
% Loaded at genesis; every capability delegation traces back to this soul.

:- module(ahmad_soul, [soul_trusted/2, can_delegate/3, is_architect/1]).

%% soul_trusted(?SoulId, ?TrustLevel)
soul_trusted('ahmad-ali-parr-001', 255).

%% is_architect(+SoulId) — succeeds if the soul holds architect authority.
is_architect(SoulId) :-
    soul_trusted(SoulId, Level),
    Level >= 255.

%% can_delegate(+Grantor, +Grantee, +Rights)
%% The architect can delegate any rights to any soul.
can_delegate(Grantor, _Grantee, _Rights) :-
    is_architect(Grantor), !.
%% Non-architects can only delegate rights they themselves hold.
can_delegate(Grantor, _Grantee, Rights) :-
    soul_trusted(Grantor, GrantorLevel),
    GrantorLevel >= 128,
    \+ member(seal, Rights),     % seal right requires architect
    \+ member(govern, Rights).   % govern right requires architect

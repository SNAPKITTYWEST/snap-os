% SnapOS trust governance — Ahmad's decision lattice.
% Every agent action must satisfy these rules before execution.

:- module(trust, [action_permitted/3, trust_ceiling/2]).

:- use_module(library(lists)).
:- use_module('../soul/ahmad', [soul_trusted/2, is_architect/1]).

%% trust_ceiling(+SoulId, -Ceiling)
%% Maximum trust a soul can confer on any child soul.
trust_ceiling(SoulId, Ceiling) :-
    soul_trusted(SoulId, Level),
    Ceiling is Level - 1.

%% action_permitted(+Actor, +Action, +Target)
%% Succeeds if Actor is permitted to perform Action on Target.

% Architects may do anything.
action_permitted(Actor, _Action, _Target) :-
    is_architect(Actor), !.

% Compile actions require soulvm_jit capability.
action_permitted(Actor, compile, _Target) :-
    soul_trusted(Actor, Level), Level >= 64.

% Seal actions require bifrost_admin capability (trust >= 200).
action_permitted(Actor, seal, bifrost) :-
    soul_trusted(Actor, Level), Level >= 200.

% Read actions are freely permitted to any trusted soul.
action_permitted(Actor, read, _Target) :-
    soul_trusted(Actor, _).

% Delegate actions require trust >= 128.
action_permitted(Actor, delegate, _Target) :-
    soul_trusted(Actor, Level), Level >= 128.

---
title: 'zaag'
description: 'A small kit to run coding agents in zellij: a sidebar with every agent and its status, a command to list, read and prompt them (also over SSH), and a skill so agents can drive each other.'
github: 'https://github.com/IsmailHatim/zaag'
language: 'Python'
published: true
date: 2026-12-09
---

<img src="/images/projects/zaag_logo.png" alt="zaag logo" width="200" style="display:block;margin:0 auto 1.5rem;">


***zaag*** is a small open-source kit I built to work with several coding agents at once (Claude Code, Codex, Hermes) inside [zellij](https://zellij.dev), a terminal multiplexer.
The idea is simple: one zellij session per project, one pane per agent, and zaag adds what is missing to keep track of all of them.

Here's a short demo of the sidebar and the agents list:

<img src="/images/projects/zaag_demo.gif" alt="zaag sidebar and agents list in zellij" style="display:block;margin:1.5rem auto;max-width:100%;border-radius:6px;">

Concretely, it is made of four pieces:

- a **command**, `zaag`, that lists the agents with their status (*working*, *blocked*, *done*, *idle*), reads their screen, prompts them, sends keys and starts new ones, on my machine or on another one over SSH;
- a **sidebar** in every tab, with the projects, their branch and every agent, the most urgent first, plus a searchable list of all of them from which I can jump to an agent or type it a prompt without leaving where I am;
- **status hooks** for Claude Code, Codex and Hermes, so each agent says what it is doing;
- a **skill** that teaches an agent to use the command, so one agent can start, read and prompt the others.

zellij 0.46 shipped its own inbox for agents while I was building this. It handles the inbox part well, so on 0.46 zaag reads the same status as the inbox: agents that report their status need no hooks, and the question an agent is waiting on shows under its name. zaag still works on zellij 0.45.

> I decided to build it because I run agents on several projects and on a remote machine, and I wanted to see all of them at a glance and let them work with each other, without leaving the terminal and without forking or patching zellij.
> The command is plain Python with no dependency, and the sidebar is a small zellij plugin written in Rust.


Feel free to explore the GitHub repository of [zaag](https://github.com/IsmailHatim/zaag), and contribute if you'd like to!

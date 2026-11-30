---
title: "Sample"
owner: "@alice"
decisions: [ADR-shared-00001]
---

# Sample

## Choices

- Format: ADR-shared-00001.
- spec-level: internal layout.

## Behaviour

### BHV-sample-001: Greets a named user

- Status: active
- Given: a user named Ada
- When: the user opens the app
- Then: the app shows "Hello, Ada"

### BHV-sample-002: Greets in the user's language

- Status: planned
- Given: a user whose language is French
- When: the user opens the app
- Then: the app shows "Bonjour"

### BHV-sample-003: Greets with the time of day

- Status: retired: replaced by a fixed greeting
- Given: a user who opens the app in the morning
- When: the app starts
- Then: it shows "Good morning"

# Easy Wardrobe architecture

## Current boundary

Easy Wardrobe is local-first. Wardrobe items, outfits, OOTD history, preferences, reminders, recommendations, and backup import/export run on the device through AsyncStorage and local services. The app does not require an account, network connection, or general-purpose application API for its core flows.

The profile screen labels this state as **Local-first mode active**. The existing `backend/` service is an optional development scaffold for image processing and health checks; it is not the source of truth for user data and is not connected to the normal application repository layer.

## Why local-first is the current decision

This keeps the app usable offline, avoids sending personal wardrobe records or images to a server by default, and makes backup/restore explicit through a user-selected JSON file. It also matches the current repository design: data modules own persistence and screens call those modules directly.

## Backend integration boundary

Do not add broad synchronization or authentication implicitly. If cloud features are added later, introduce a separate API client and synchronization layer rather than replacing the local repositories in place. That layer should define:

- authentication and account ownership;
- an explicit conflict-resolution policy for wardrobe, outfit, and OOTD records;
- opt-in image upload behavior and retention rules;
- offline queueing and retry behavior; and
- production CORS, secrets, rate limits, and observability.

Until those decisions are made, the backend should remain optional. The image service may use the backend for its narrow image-processing capability, while all other features remain local.

## Backup contract

Backups use `exportVersion: 1` and include preferences, active and archived wardrobe items, outfits and their relationships, OOTD entries and their relationships. Restore is destructive by design: the profile flow asks for confirmation before replacing all local repositories. Unsupported versions and incomplete JSON structures are rejected before any data is written.

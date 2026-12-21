# FarmX Vet: from sample data to the real API

The app talks to data only through `VetRepository` in `src/repositories/vetRepository.ts`.
Today `mockVetRepository.ts` answers. To go live, write `apiVetRepository.ts` with the same
interface and switch it in `src/repositories/index.ts`. Screens do not change.

Routes below were read from `backend/FARMAX-Backend/services/vet-service/src/features/*/*.routes.ts`
on 19 December 2026. Prefix: `/vet/doctor`, unless a full path is given.

## Methods and routes

| App method | Route |
| --- | --- |
| `me`, `updateMe` | `GET /me`, `PATCH /me` |
| `setOnline` | `PUT /me/presence`, then `POST /me/presence/heartbeat` while online |
| `queue`, `accept` | `GET /queue`, `POST /queue/:id/accept` |
| `consults`, `consult` | `GET /consultations`, `GET /consultations/:id` |
| `workspace` | `GET /consultations/:id/workspace` |
| `start`, `complete`, `markNoShow` | `POST /consultations/:id/start`, `/complete`, `/no-show` |
| `saveNotes`, `finalizeNotes`, `addAddendum` | `PUT /consultations/:id/notes`, `POST .../notes/finalize`, `POST .../notes/addenda` |
| `addFollowUp`, `setFollowUp` | `POST /consultations/:id/follow-ups`, `POST /follow-ups/:id/status` |
| Voice call | `POST /consultations/:id/call` (the server rings both phones) |
| `conversations` | `GET /conversations` |
| `chat`, `send`, `retry`, `markRead` | Socket: `POST /vet/chat/connect-token`, `GET /vet/chat/ws`; messages `message.send`, `message.read`, `message.new`, `message.delivered` |
| `subscribe`, `onEvent` | Same socket: `queue.subscribe`, `queue.updated`, `consult.status` |
| `templates` | `GET /rx-templates` |
| `prescriptions`, `prescription` | `GET /prescriptions`, `GET /prescriptions/:id` |
| `saveDraft` | `POST /prescriptions`, `PUT /prescriptions/:id` |
| Quantity, hold days and warnings in the builder | `POST /prescriptions/quote` (the server decides; `src/domain/rx.ts` is only for instant feedback) |
| `issue` | `POST /prescriptions/:id/issue` |
| Replace | `POST /prescriptions/:id/supersede` |
| `cancelRx`, `saveOutcome` | `POST /prescriptions/:id/cancel`, `PUT /prescriptions/:id/outcome` |
| Clearance certificate | `POST /withdrawals/:id/clearance` |
| `outside`, `rejectOutside`, countersign | `GET /outside-prescriptions` (and `/:id`), `POST .../:id/reject`, `POST .../:id/countersign` |
| `labTests`, `requestLab` | `GET /labs/catalog`, `GET /labs/pickup-slots`, `POST /labs/requests` |
| `patients`, `patient` | `GET /patients`, `GET /patients/:farmId` |
| `availability`, `saveHours` | `GET /me/availability`, `PUT /me/availability` |
| `addTimeOff`, `removeTimeOff` | `POST /me/time-off`, `DELETE /me/time-off/:id` |
| Reviews | `GET /me/reviews` |
| `analytics`, `dashboard` | `GET /me/stats` covers a part, see below |

## Missing on the server

I found no route a vet can use for these:

1. **Video calls.** The call route accepts only `VOICE` consults. Video needs a provider and a join token route.
   `FEATURES.video` turns itself off when `DATA_SOURCE` is `'api'`.
2. **Sign in and applying without a farmer account.** `/vet/applications` needs a signed-in farmer.
   Decide how a new vet signs in and applies.
3. **List of the vet's lab requests and results.** Only the catalogue, pickup slots and new requests exist.
4. **Medicine search for vets.**
5. **Quick replies** saved on the server.
6. **Notifications list** (the bell). Push needs a device token route for this app.
7. **Charts**: consults per day by mode, busy hours, common diagnoses, rating over time, comparison with the period before.
8. **Payouts** to the vet. The app shows only the fees farmers paid.
9. **Vet desk contact** (email or phone) for the Help screen.

## Check while connecting

- Time limits are constants in `src/domain/consult.ts` (`LIMITS`). Read them from the vet settings.
- `SAMPLE_INTERACTIONS` in `src/domain/rx.ts` and every dose, hold time and lab value in `src/mocks/seed.ts` are placeholders, not medical guidance. Do not ship them.
- Files: attaching a document adds a sample PDF. A document picker and upload are needed.
- The release build is signed with the debug key. Create a real key before the Play Store.
- `DATA_SOURCE = 'api'` in `src/core/config/features.ts` also removes the demo panel.

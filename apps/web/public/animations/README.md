# Animations

The dashboard plays one per count, looping (`features/dashboard/components/kpi-scene.tsx`).
Empty lists, the photo cards, the customer portal and the sign-in screen play the drawings
named in `src/shared/illustrations.ts` once, through `EmptyState`
(`src/shared/components/empty-state.tsx`); the player is `src/shared/components/lottie-scene.tsx`.

Free animations from LottieFiles, each "Free to use under the Lottie Simple License"
(https://lottiefiles.com/page/license): commercial use allowed, no attribution required,
not to be redistributed as standalone files.

| File                 | Animation                                                                      | Author          |
| -------------------- | ------------------------------------------------------------------------------ | --------------- |
| `car-working.lottie` | [Car Services](https://lottiefiles.com/free-animation/car-services-ELoRhU5fKV) | Smashing Stocks |
| `car-waiting.lottie` | [Wrench](https://lottiefiles.com/free-animation/wrench-6MVaBTVjrH)             | manju           |
| `car-ready.lottie`   | [Car](https://lottiefiles.com/free-animation/car-VlalxTLVr4)                   | Taras Skytskyi  |

Drawn for CarStatus in the same palette (own work, no license terms):

| File                        | Shows                                                     |
| --------------------------- | --------------------------------------------------------- |
| `open-orders.lottie`        | A work order whose items get ticked                       |
| `today-appointments.lottie` | A calendar where today is circled and confirmed           |
| `pending-requests.lottie`   | A customer's message with typing dots and a waiting badge |
| `empty-orders.lottie`       | A car driving into the shop's door                        |
| `empty-search.lottie`       | A magnifier sweeping over a list                          |
| `empty-vehicles.lottie`     | A car with its key dropping in                            |
| `empty-customers.lottie`    | Two people and a "+" badge                                |
| `empty-repairs.lottie`      | A turning gear over three stages that get checked         |
| `empty-catalog.lottie`      | A wrench coming out of an open box                        |
| `empty-photos.lottie`       | A camera taking a shot, with the flash                    |
| `all-done.lottie`           | A green check with sparkles                               |

The empty-state drawings are drawn straight on a 200 × 160 canvas that their art fills, so
they need no crop. They play once (two seconds) and stay on their last frame, which is the
finished picture.

Every file is cropped to the area its art covers: the original layers sit in a precomposition
shifted by the crop, and the canvas is that area. LottieFiles canvases are mostly empty, so
without the crop the drawing shrinks to a corner of the card. Crop a replacement the same way.

`dotlottie-player.wasm` is the player runtime copied from `@lottiefiles/dotlottie-web` (see
`kpi-scene.tsx`), so the app never loads it from a CDN. Copy it again when that package is
upgraded.

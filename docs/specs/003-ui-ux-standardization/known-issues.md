# Known issues found while building M0

Found by the Playwright characterization run and axe on 2026-12-22. Each row names the milestone that fixes it. Tick when fixed and link the commit.

| ID   | Where               | Issue                                                                                                                                        | Fix in |
| :--- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------- | :----- |
| K-1  | `useWebSocket`      | Re-rendering with a new user/event closes a socket that is still connecting, which logs "Lỗi kết nối WebSocket" and reconnects twice on load | M4     |
| K-2  | Lounge filter chips | Raw i18n key `dashboard.filter_voting` shown as the chip label                                                                               | M3     |
| K-3  | Event page (PIN)    | PIN dialog and sign-in dialog open at the same time on top of each other                                                                     | M2     |
| K-4  | Event page          | "Đang xác thực quyền người tạo..." heading stays forever, for guests and hosts                                                               | M3     |
| K-5  | Vote button         | Accessible name is only the count ("0"); no "Bình chọn …" label                                                                              | M3     |
| K-6  | Event page / Create | "Thời gian" proposal input and the create-form time input have no label (axe `label`, critical)                                              | M1/M3  |
| K-7  | Create form         | Step numbers repeat: "4 Loại bia" and "4 Mã PIN"                                                                                             | M3     |
| K-8  | Guest register      | "Tên Thật (Tùy chọn)" is marked `required`                                                                                                   | M3     |
| K-9  | PIN inputs          | `aria-label`s are English ("Digit 1 of 6-digit PIN") in a Vietnamese UI                                                                      | M1     |
| K-10 | Navigation dock     | On 390 px "Kèo Của Tôi" wraps to 3 lines; aria-label "Quick Navigation" is English; items are buttons, not links                             | M2/M3  |
| K-11 | Lounge              | "Phiên bản Premium" label has no meaning for users                                                                                           | M3     |
| K-12 | WebSocket server    | Actions closer than 500 ms are dropped silently (`RATE_LIMIT_MS`), so a quick second tap does nothing and shows no message                   | M4     |
| K-13 | Toast               | `setTimeout` is not cleared, so a second toast is hidden early by the first one's timer                                                      | M1     |
| K-14 | Lock dialog         | Time field is empty when options are free text (not ISO datetime) while place and beer are prefilled                                         | M3     |

## Security notes (outside this spec, reported to the user)

| ID  | Where              | Note                                                                                                                   |
| :-- | :----------------- | :--------------------------------------------------------------------------------------------------------------------- |
| S-1 | `POST /api/events` | Creates an event with `creatorId` taken from the request body, no auth check, so anyone can create events as anyone    |
| S-2 | Event storage      | `partyPin` is stored in plain text next to its hash, and `server/db.json` (committed) contains a real PIN and an email |

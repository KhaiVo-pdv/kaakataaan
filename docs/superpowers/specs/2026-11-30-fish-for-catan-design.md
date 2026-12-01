# Kaakataaan — E&P kịch bản 3: Fish for Catan — thiết kế

Ngày 2026-11-30. Trạng thái: **Khai đã duyệt (2026-11-30). Bước 1–4 đã xong (luật chơi đã đủ).** Bản này có cả trong Project (`claude/fish-for-catan-design.md`) và trong repo (`docs/superpowers/specs/2026-11-30-fish-for-catan-design.md`).

## Bước 1 (bản đồ + lobby): đã làm
- `scenarios.js`: `fishForCatan` chọn được (`ready: true`), 15 điểm, các cờ `startGold: 2`, `crews`, `lairs`, `fish`.
- `maps.js`: `EP_MAPS.fishForCatan` dùng đảo xuất phát và ghế của Pirate Lairs.
  - Vùng Bắc 11 ô: 6 đất, 3 mỏ vàng, 2 bãi cá. Vùng Nam 11 ô: 6 đất, 2 mỏ vàng, 3 bãi cá.
  - Số của bãi cá chia từ bộ 1–6, mỗi số một bãi (thừa 1 số).
  - Ô `C` là Hội đồng Catan, nằm ở vùng biển trống phía đông đảo.
- `seafarers/board.js` `makeSea`: ô biển mang thêm `fish`/`num`/`council` khi có (bản đồ khác không đổi).
- `explore.js`: thêm `missions.fish`; `s.explorers.council = { hex, harbors }`, với 2 bến là hai góc phía tây của ô; `s.explorers.hauls = {}`. Bãi cá lật lên thì cho 2 vàng (như ô biển).
- `pirateShip.js`: tàu cướp biển không đặt được lên Hội đồng Catan.
- Kiểm tra: rules 241, sim (Fish for Catan 10/10 ván kết thúc), dấu vân tay Base + Seafarers + Land Ho! + Pirate Lairs giống hệt.
- **Ghi chú cho bước 4 (cân bằng):**
  - Đường từ nhà cảng tới bến Hội đồng Catan lệch giữa các ghế (2 tới 5 cạnh). Phải chọn lại ghế hoặc dời Hội đồng Catan.
  - Một số trong 1–6 không có bãi cá. Cần quyết định có cho đổ lại khi ra số đó không.

## Bước 2 (mẻ cá): đã làm
- `fish.js` (mới): `fishSpots(s, n)` tìm bãi cá đã lật có số `n`, chưa có cá, không có cướp biển, và trong kho còn mẻ cá (tối đa `FISH_HAULS = 6` trên bàn). `rollForHaul(s, die)`.
- Đầu ván đổ 1 lần, chỉ trong Fish for Catan.
- `game.js`: hành động `epFishRoll` (đi tàu, mỗi lượt 1 lần, `s.explorers.fishRolled`). Đổ xúc xắc làm tàu đang đi dừng lại. Đặt tàu cướp biển lên bãi có mẻ cá thì mẻ cá về kho.
- Số không có bãi cá thì không đặt gì (giữ đúng sách, không đổ lại).
- Bot: đổ đầu pha đi tàu khi đã có bãi cá được lật. UI: nút 🎲 Thả mẻ cá, thông báo kết quả, 2D có nhãn 🐟 trên bãi cá có mẻ cá.
- Kiểm tra: rules 247, sim (Fish for Catan 10/10), dấu vân tay giống hệt.

## Bước 3 (đánh cá + giao cá): đã làm
- `rules.js`: `cargoRoom(ship)` trả 0 khi tàu chở cá (mẻ cá chiếm cả khoang). Mọi chỗ kiểm tra chỗ trống trên tàu đều dùng hàm này (người khai hoang, thủy thủ, đón ở hang, bot).
- `fish.js`: `fishSupply` (6 trừ số mẻ trên bãi và trên tàu), `catchSpot`, `canDeliver`.
- `game.js`: `epCatch` (tàu trống sát bãi có cá thì lấy cá, không tốn bước), `epDeliver` (tàu có cá chạm bến Hội đồng Catan thì giao, tiến 1 ô thanh `fish`). Cướp biển không lấy cá trên tàu.
- Bot (cơ bản): tàu có cá chạy về Hội đồng. Tàu trống đón người khai hoang hoặc thủy thủ đang chờ trước, rồi mới đi bắt cá.
- Ghi chú cho bước 4: thanh cá chưa có giới hạn (bot đã đạt 9 ô, tức 6 điểm + 👑). Cá trên tàu của người đã rời ván không quay lại kho.
- UI: nút 🐟 Bắt cá / 🐟 Giao cá, nhãn 🐟 trên tàu, thông báo khi giao cá.
- Kiểm tra: rules 254 (có test bot thật sự giao cá), sim (Fish for Catan 10/10), dấu vân tay giống hệt.

## Bước 4 (điểm, bot, cân bằng): đã làm
- `scenarios.js`: `missionVPCap: 4`, tức mỗi thanh nhiệm vụ cho tối đa 4 điểm (6 ô); đi xa hơn vẫn tranh 👑. Chỉ áp dụng cho Fish for Catan. `missions.js` đọc giới hạn này.
- Ghế riêng cho Fish for Catan: `{2:[3,5], 3:[3,2,0], 4:[2,3,1,0]}`. Người đi đầu được ghế mạnh để bù lợi thế của những người đi sau.
- Người chơi rời ván thì cá trên tàu của họ quay lại kho.
- Không dời Hội đồng Catan: thử các vị trí khác theo đường đi từ từng ghế, kết quả không tốt hơn vị trí hiện tại.
- Thử giới hạn 3 điểm: ván dài hơn mà điểm nhiệm vụ gần như không giảm, nên giữ 4.
- Kết quả (bot normal, 60–150 ván mỗi cấu hình; dao động khá nhiều giữa các bộ seed):

  | Số người | Vòng/ván | Điểm nhiệm vụ của người thắng | Tỉ lệ thắng theo ghế |
  |---|---|---|---|
  | 2 | ~20–21 | ~6 | khoảng 42–46/54–58 |
  | 3 | ~18,7 | ~5,8 | khoảng 40/33/26 |
  | 4 | ~17,3 | ~5,7 | khoảng 22/30/18/30 |

- Điểm nhiệm vụ (~6) cao hơn mục tiêu 4–5; giảm nữa thì ván dài hơn. Bot chưa được chỉnh thêm.
- Kiểm tra: rules 257, sim (Fish for Catan 10/10), dấu vân tay giống hệt.

## 1. Mục đích
Kịch bản 3 trong 5 kịch bản E&P, thắng ở **15 điểm**. Kịch bản này thêm nhiệm vụ **đánh cá**, và vẫn giữ nhiệm vụ **hang cướp biển** của kịch bản 2, nên có hai thanh nhiệm vụ. Mục tiêu dài hạn: làm xong các bản mở rộng, rồi đổi tên game và đưa lên Steam.

## 2. Mục tiêu / Không làm / Thất bại nếu
- **Mục tiêu:** đủ luật theo sách; bot chơi được và ván nào cũng kết thúc; có 2D, 3D, HUD và luật có hình; chơi được 2–4 người.
- **Không làm:** 5–6 người; vòng tự đặt nhà đầu ván; chép bản đồ gốc; kết hợp với bản mở rộng khác.
- **Thất bại nếu:** Base, Seafarers, Land Ho! hoặc Pirate Lairs chạy khác đi (kiểm bằng dấu vân tay); bot bị kẹt; ván quá dài.

## 3. Quyết định
- Khai: thiết kế ngắn này được duyệt nguyên vẹn, gồm cả phần giữ hang cướp biển theo sách.
- Giữ các quyết định chung của E&P: xuất phát cố định; Claude thiết kế bản đồ và cân bằng bằng bot; Claude thiết kế điểm của thanh nhiệm vụ rồi cân bằng.

## 4. Các cách đã cân nhắc
1. **Dùng lại toàn bộ phần của Pirate Lairs, thêm `fish.js` và ô Hội đồng Catan (đã chọn).**
2. Bỏ phần hang: lệch sách, trong khi code hang đã có sẵn.
3. Làm Hội đồng Catan thành ô đất: sai luật, vì sách tính nó là ô biển có giới hạn.

## 5. Luật (theo sách)
- **Bản đồ:** hai vùng úp có 5 bãi cá (Bắc 2, Nam 3) và 5 mỏ vàng có hang (Bắc 3, Nam 2), cùng các ô đất. Ô **Hội đồng Catan** là ô biển có 2 bến. Không làm đường trên các cạnh của nó giáp ô biển khác, không xây ở các góc chỉ giáp biển của nó, và không đặt tàu cướp biển lên nó.
- **Bãi cá:** là ô biển, có một số từ 1 đến 6. Lật trúng bãi cá thì nhận 2 vàng.
- **Mẻ cá:** có tất cả 6 mẻ. Đầu ván đổ 1 xúc xắc: số trùng với một bãi cá **đã lật** thì đặt mẻ cá lên đó (lúc đầu ván thường chưa có bãi nào lật). Mỗi lượt, trong lúc đi tàu, được đổ 1 lần để đặt 1 mẻ lên bãi đã lật có số trùng, nếu bãi đó chưa có mẻ cá và không có tàu cướp biển. Không đổ khi một tàu đang đi dở.
- **Đánh cá:** tàu **trống** có một đầu chỉ vào bãi cá có mẻ cá thì lấy mẻ cá; mẻ cá chiếm cả khoang. Không tốn bước đi.
- **Giao cá:** tàu chở cá có một đầu chỉ vào bến của Hội đồng Catan thì giao; mẻ cá về kho và người giao tiến 1 ô trên thanh "fish". Không tốn bước đi.
- **Cướp biển:** đặt lên bãi cá có mẻ cá thì mẻ cá về kho; không cướp cá trên tàu.
- **Nhiệm vụ:** 2 thanh (hang và cá), mỗi thanh có lá thưởng +1 riêng cho người dẫn đầu. Thắng khi đạt 15 điểm trong lượt của mình.

## 6. Các bước (mỗi bước: đề xuất → Khai OK → code → test → người kiểm tra → push)
1. Bản đồ + lobby (có Hội đồng Catan, bãi cá): ✅ đã xong.
2. Mẻ cá (đổ xúc xắc đặt mẻ cá): ✅ đã xong.
3. Đánh cá + giao cá: ✅ đã xong.
4. Điểm, bot, cân bằng: ✅ đã xong.
5. Hình 2D/3D
6. Luật có hình + thanh nhiệm vụ thứ hai

# Kaakataaan — E&P kịch bản 3: Fish for Catan — thiết kế

Ngày 2026-11-30. Trạng thái: **Khai đã duyệt (2026-11-30).** Bản này có cả trong Project (`claude/fish-for-catan-design.md`) và trong repo (`docs/superpowers/specs/2026-11-30-fish-for-catan-design.md`).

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
1. Bản đồ + lobby (có Hội đồng Catan, bãi cá)
2. Mẻ cá (đổ xúc xắc đặt mẻ cá)
3. Đánh cá + giao cá
4. Điểm, bot, cân bằng
5. Hình 2D/3D
6. Luật có hình + thanh nhiệm vụ thứ hai

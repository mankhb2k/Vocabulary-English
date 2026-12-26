# Quy tắc tạo ảnh cho Library

Mục tiêu: nhìn ảnh là đoán được nghĩa. Người học là người Việt, nên cảnh trong ảnh phải gần gũi với đời sống của họ.

## Người và bối cảnh

- Nhân vật chủ yếu là người Việt Nam, sau đó là người Đông Á và Đông Nam Á.
- Đa dạng tuổi, giới tính, vóc dáng và nghề nghiệp.
- Người nước ngoài chỉ xuất hiện khi nghĩa cần đến, ví dụ du khách hỏi đường, đồng nghiệp nước ngoài.
- Bối cảnh là Việt Nam đời thường, hiện đại: quán ăn, con hẻm, chợ, chung cư, lớp học, văn phòng, đường nhiều xe máy.
- Tránh kiểu ảnh quảng bá du lịch. Không gắn nón lá hay áo dài vào cảnh không cần.

## Nội dung ảnh

- Mỗi ảnh diễn tả **một nghĩa** (một `sense`) của từ.
- Động từ phải thấy được hành động đang diễn ra, không chỉ có người đứng tạo dáng.
- Một nhân vật chính, đủ lớn để còn đọc được khi ảnh thu nhỏ. Càng ít người phụ càng tốt.
- Nghĩa trừu tượng (`be`, `exist`, `matter`, `depend`) thì chọn một tình huống cụ thể.
- **Không có chữ trong ảnh**: không chú thích, biển hiệu đọc được, logo hay watermark. Ngoại lệ: chữ chính là nghĩa cần học, như `manifest` (tờ khai hàng) hoặc `sentence` (câu văn).
- Không dùng người thật, người nổi tiếng hay thương hiệu. Không có cảnh máu me, bạo lực. Trẻ em chỉ xuất hiện trong sinh hoạt bình thường.

## Câu mô tả ảnh

Mỗi ảnh đi kèm một cụm tiếng Anh ngắn nói đúng việc đang diễn ra, ví dụ *waiting for the bus*.

- Dài 3–7 từ, chữ thường, không có dấu chấm.
- Phải chứa từ gốc hoặc một dạng của từ. Ưu tiên lấy cụm đã có trong `note` của thẻ.
- Câu mô tả là **dữ liệu của thẻ, không vẽ vào ảnh**. Web hiển thị chữ đè lên hoặc ngay dưới ảnh. Cách này đảm bảo đúng chính tả, sửa được mà không phải tạo lại ảnh, tìm kiếm được, và ẩn được khi luyện đoán từ.

Lưu trong `cards.json` theo khóa ảnh, nên đổi thứ tự ảnh không làm câu đi lạc sang ảnh khác:

```json
"captions": { "vocabulary/wait/abc123.webp": "waiting for the bus" }
```

Web neo chữ vào góc dưới bên trái của khung ảnh (cả trên thẻ danh sách và trang chi tiết), cỡ chữ co giãn theo bề rộng khung và tự xuống dòng. Vì chữ che một phần dưới ảnh, **đừng đặt chi tiết quan trọng ở góc dưới bên trái**.

## Thông số

| Mục | Giá trị |
| --- | --- |
| Model | `gpt-image-2.6-flare` |
| Kích thước | 1200×800 (3:2) |
| Chất lượng | `low`, khoảng $0.017 một ảnh. Ảnh lỗi thì tạo lại ở mức cao hơn. |
| Định dạng | `webp`, nén 88 |

## Mẫu prompt

Viết bằng tiếng Anh, gồm cảnh cụ thể rồi đến đoạn phong cách dùng chung.

```
<ai, là người Việt> <đang làm gì> <ở đâu tại Việt Nam>. <chi tiết cho thấy rõ nghĩa>. <hậu cảnh đời thường>.
Photorealistic editorial photograph, natural light, shallow depth of field, landscape composition readable at thumbnail size, one clear main subject, large in the frame. No text, no captions, no signs with lettering, no logos, no watermark.
```

Thêm vào prompt: `Keep the bottom-left corner free of important details.`

Ví dụ cho `wait`:

```
A young Vietnamese office worker waiting at a city bus stop in Vietnam on a rainy late afternoon, holding a folded umbrella, leaning slightly forward to look down the street for the bus and glancing at a wristwatch. Behind them: a leafy tree-lined street, motorbikes with riders in raincoats, small shophouses.
```

## Kiểm tra trước khi tải lên

- Che câu mô tả đi, nhìn ảnh có đoán được hành động không?
- Bàn tay, khuôn mặt, đồ vật có bị méo không?
- Có chữ lạ nào lọt vào ảnh không?
- Người và bối cảnh có đúng quy tắc ở trên không?
- Câu mô tả có khớp với ảnh không?

## Quy trình

1. Tạo vào `library/drafts/` (không commit).
2. Duyệt theo danh sách kiểm tra.
3. `node scripts/add_images.mjs <từ> <ảnh> "câu mô tả"` để tải lên R2 và ghi vào `cards.json`.
4. Đồng bộ lên D1 theo [README](README.md).

Ảnh đã có từ trước quy tắc này được giữ nguyên, chỉ thay khi có yêu cầu.

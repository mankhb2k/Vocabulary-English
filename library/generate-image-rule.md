# Kế hoạch tạo ảnh cho Library

Mục tiêu: **nhìn ảnh là đoán được nghĩa**. Người học là người Việt, nên cảnh gần gũi thì dễ nhớ hơn.

## Cách dùng file này

Trừ mục **Bắt buộc**, mọi thứ ở đây là **gợi ý**: điểm xuất phát khi chưa có ý tưởng, và cách giữ cho các ảnh trông cùng một thế giới. Nó không đúng cho mọi từ. Có cách thể hiện nghĩa rõ hơn thì cứ làm khác: đổi nhân vật, địa điểm, góc chụp hoặc phong cách. Ảnh đúng nghĩa quan trọng hơn ảnh đúng khuôn.

## Bắt buộc

- Ảnh phải giúp hiểu đúng nghĩa đang dạy.
- Không có chú thích hay watermark vẽ vào ảnh. Chữ chỉ xuất hiện khi nó là một phần tự nhiên của cảnh (biển hiệu, nhãn hàng) hoặc chính là nghĩa cần học (`manifest`: tờ khai hàng, `sentence`: câu văn).
- Không dùng người thật hay người nổi tiếng. Không máu me, bạo lực. Trẻ em chỉ xuất hiện trong sinh hoạt bình thường.
- Kích thước 1200×800, định dạng `webp`.
- Ảnh được duyệt rồi mới tải lên.

---

# Gợi ý

## Phong cách

Mặc định là **ảnh chụp đời thường**, như một khoảnh khắc bắt gặp được:

- Ánh sáng tự nhiên, sáng và mềm; màu trung tính hơi ấm.
- Góc ngang tầm mắt, cỡ cảnh trung, hậu cảnh hơi mờ.
- Một hành động chính, đủ lớn để còn đọc được khi ảnh thu nhỏ.
- Đang làm việc đó, thay vì đứng tạo dáng nhìn máy ảnh.

Đợt 20 ảnh động từ lõi đã đúng hướng này, nhưng có vài điểm nên tránh lặp lại: khuôn mặt na ná nhau và quá xinh, đồ đạc quá sạch, ai cũng tươi cười, địa danh (Hồ Gươm, Nhà thờ Đức Bà) xuất hiện dễ như ảnh du lịch.

Phong cách khác nên dùng khi ảnh chụp không nói rõ được:

| Cách | Hợp với | Ví dụ |
| --- | --- | --- |
| Minh họa phẳng, đơn giản | Vị trí, thời gian, quan hệ trừu tượng | `between`, `until` |
| Hai khung trước / sau hoặc trái / phải | Đối lập, nguyên nhân, thay đổi | `although`, `become` |
| Cận cảnh bàn tay, đồ vật | Thao tác nhỏ | `press`, `fold` |
| Phóng đại, hài hước | Mức độ, cảm xúc | `huge`, `exhausted` |
| Cùng một cảnh, đổi một chi tiết | Cặp từ dễ nhầm | `a few` và `few` |

## Thương hiệu quen thuộc

Được dùng khi nó làm cảnh giống đời thật: xe Honda ngoài hẻm, lon Coca trên bàn nhựa, điện thoại iPhone, biển Highlands Coffee, áo Grab của bác tài. Không cần cố tránh, cũng không cần cố nhét vào.

- Để thương hiệu là một phần của cảnh, không phải thứ nổi nhất, trừ khi chính nó giúp hiểu nghĩa.
- Tránh gắn thương hiệu với cảnh xấu (đồ hỏng, đau bụng, bị lừa) và đừng để ảnh trông như quảng cáo.
- Model hay vẽ sai logo và chữ. Sai rõ thì tạo lại, hoặc để logo mờ, nghiêng, ở xa.

## Nhân vật

Một gia đình và vài người quen, dùng lại để người học thấy quen mặt. Tên viết không dấu để đặt được vào câu tiếng Anh. Câu tiếng Anh trong ngoặc dùng để dán vào prompt.

| Tên | Là ai | Mô tả cho prompt |
| --- | --- | --- |
| **Mai** | 26 tuổi, nhân viên văn phòng, nhân vật chính | `Mai, a 26-year-old Vietnamese woman with shoulder-length black hair tied low, sage green shirt, beige trousers` |
| **Nam** | 20 tuổi, sinh viên, em trai Mai | `Nam, a 20-year-old Vietnamese male student, short messy hair, round glasses, grey T-shirt, black backpack` |
| **Minh** | 32 tuổi, lập trình viên, anh cả | `Minh, a 32-year-old Vietnamese software developer, slightly chubby, short hair, navy polo shirt` |
| **An** | 7 tuổi, con gái Minh | `An, a 7-year-old Vietnamese girl with two short pigtails, yellow T-shirt` |
| **Lan** | 54 tuổi, mẹ, bán tạp hóa | `Lan, a 54-year-old Vietnamese shop owner, hair in a simple bun, plum-coloured blouse, reading glasses on a cord` |
| **Hung** | 58 tuổi, bố, thợ sửa xe | `Hung, a 58-year-old Vietnamese motorbike mechanic, grey-flecked hair, sun-tanned skin, faded blue work shirt` |
| **Hoa** | 76 tuổi, bà ngoại | `Grandma Hoa, a 76-year-old Vietnamese woman, white hair in a bun, dark floral blouse` |
| **Linh** | 26 tuổi, y tá, bạn thân của Mai | `Linh, a 26-year-old Vietnamese nurse, short bob haircut, darker skin, white or light blue uniform` |
| **Tom** | 35 tuổi, đồng nghiệp người nước ngoài, cũng hay đi du lịch | `Tom, a 35-year-old foreign man, tall, light brown beard, plain denim shirt` |

- Người qua đường, khách hàng, đồng nghiệp khác thì tự do, nên đa dạng tuổi, vóc dáng, màu da và nghề.
- Quần áo đổi theo cảnh (đồ ngủ, áo mưa, đồ công sở). Giữ kiểu tóc, kính và vóc dáng để còn nhận ra.
- Người Việt và người châu Á là chủ đạo. Người nước ngoài xuất hiện khi nghĩa cần đến. Không gắn nón lá hay áo dài vào cảnh không cần.

**Không cần giữ đúng khuôn mặt.** Tả nhân vật bằng chữ trong prompt là đủ. Mặt giữa các ảnh khác nhau cũng không sao, không cần ảnh tham chiếu.

## Địa điểm chủ đạo

| Địa điểm | Hợp với | Chi tiết gợi không khí |
| --- | --- | --- |
| Nhà chung cư hoặc nhà ống: phòng khách, bếp, ban công | Sinh hoạt, gia đình, cảm xúc | Nồi cơm, mâm cơm tròn, dép ở cửa, chậu cây |
| Con hẻm và trước cửa nhà | Chào hỏi, hàng xóm, chuyển động | Xe máy dựng sát tường, dây điện, giàn hoa giấy |
| Tiệm tạp hóa của Lan, chợ, siêu thị | Mua bán, số lượng, giá cả | Rổ rau, cân, kệ hàng |
| Quán cà phê vỉa hè, quán ăn | Trò chuyện, ý kiến, hẹn gặp | Ghế nhựa thấp, ly cà phê đá, quạt đứng |
| Văn phòng và phòng họp | Công việc, IT | Laptop, bảng trắng, ly nước |
| Trường học, giảng đường, thư viện | Học tập, suy nghĩ | Bàn gỗ, vở, cửa sổ lớn |
| Đường phố, xe buýt, trạm chờ | Đi lại, thời gian, vị trí | Nhiều xe máy, mũ bảo hiểm, áo mưa |
| Tiệm sửa xe của Hung | Sửa chữa, công cụ, hỏng và tốt | Cờ lê, lốp xe, vết dầu |
| Bệnh viện, hiệu thuốc | Sức khỏe | Ghế chờ, tủ thuốc |
| Sân bay, ga tàu, khách sạn | Du lịch | Vali, hàng người xếp |
| Công viên, bờ hồ | Thể thao, nghỉ ngơi | Người đi bộ buổi sáng, ghế đá |
| Quê, biển, núi | Thiên nhiên, thời tiết | Ruộng, mái ngói, sóng |

Thời tiết và giờ trong ngày cũng nên đổi: trưa nắng, chiều mưa, tối bật đèn.

## Gợi ý theo nhóm từ

| Nhóm | Cách thể hiện thường hiệu quả |
| --- | --- |
| Động từ, cụm động từ | Bắt đúng lúc hành động đang diễn ra |
| Describing things | Đặt cạnh cái ngược lại: xe mới và xe cũ |
| Prepositions | Một vật, một mốc, vị trí thật rõ; ít chi tiết |
| Quantifiers and pronouns | Đếm được bằng mắt: ba quả cam so với một rổ đầy |
| Linking words | Hai nửa cho hai vế: trời mưa nhưng vẫn đi |
| Modal verbs | Tình huống có cử chỉ rõ: xin phép, cấm, khuyên |
| Time and degree | Cùng một người ở hai thời điểm hoặc hai mức độ |
| Feelings and personality | Khuôn mặt kèm nguyên nhân gây ra cảm xúc |
| Conversation, Communication | Hai người và cử chỉ; câu mô tả mang lời nói |
| Work and IT, Travel | Minh ở văn phòng; Mai hoặc Tom ở sân bay |

## Dùng cho câu ví dụ sau này

Câu ví dụ mới có thể dùng tên và địa điểm ở trên, ví dụ *Mai is waiting for the bus.* hoặc *Hung fixed my motorbike.* Không bắt buộc: câu tự nhiên quan trọng hơn câu có nhân vật. Các câu ví dụ đang có không cần viết lại.

---

# Kế hoạch làm ảnh

Đã xong 159 ảnh cho các động từ dễ tả bằng một ảnh. Cảnh và câu mô tả nằm trong `library/word-images/prompts.json`, tạo bằng `scripts/generate_images.mjs`.

Còn 505 thẻ chưa có ảnh. Mỗi thẻ một ảnh ở mức `low` (khoảng $0.017) là khoảng **$8.7**, chưa tính ảnh phải tạo lại.

| Đợt | Nội dung | Số thẻ | Ước tính |
| --- | --- | --- | --- |
| 1 | Cụm động từ, động từ thường dùng còn lại | 96 | $1.7 |
| 2 | Describing things; Life, work and study; Work and IT | 172 | $3.0 |
| 3 | Giới từ, từ nối, lượng từ, thời gian và mức độ, động từ khiếm khuyết | 162 | $2.8 |
| 4 | Cảm xúc, hội thoại, giao tiếp, du lịch, suy nghĩ | 75 | $1.3 |

Đợt 3 gồm các nhóm trừu tượng nhất, nên thử phong cách minh họa trên vài ảnh trước. Trong mỗi đợt, làm khoảng 20 ảnh, xem chung trên một tấm rồi mới làm tiếp.

---

# Kỹ thuật

## Thông số

| Mục | Giá trị |
| --- | --- |
| Model | `gpt-image-2.6-flare` |
| Kích thước | 1200×800 (3:2) |
| Chất lượng | `low`; ảnh lỗi thì tạo lại ở mức cao hơn |
| Định dạng | `webp`, nén 88 |

## Mẫu prompt

Viết bằng tiếng Anh: cảnh cụ thể trước, đoạn phong cách dùng chung sau.

```
<mô tả nhân vật> <đang làm gì> <ở đâu>. <chi tiết cho thấy rõ nghĩa>. <hậu cảnh, thời tiết>.
Candid everyday photograph, soft natural light, gently blurred background, one clear action large in the frame, landscape composition readable at thumbnail size. Natural imperfect faces and lived-in surroundings. Keep the bottom-left corner free of important details. Familiar everyday brands may appear naturally in the background. No overlaid text, no captions, no watermark.
```

Với minh họa, thay câu đầu của đoạn phong cách bằng `Simple flat illustration, plain background, few objects, soft colours.`

Ví dụ cho `wait`:

```
Mai, a 26-year-old Vietnamese woman with shoulder-length black hair tied low, sage green shirt, beige trousers, waiting at a city bus stop in Vietnam on a rainy late afternoon, holding a folded umbrella, leaning forward to look down the street and checking her watch. Tree-lined street, motorbikes with riders in raincoats, small shophouses.
```

## Câu mô tả ảnh

Mỗi ảnh đi kèm một cụm tiếng Anh ngắn nói đúng việc đang diễn ra, ví dụ *waiting for the bus*.

- Thường 3–7 từ, chữ thường, không dấu chấm.
- Phải chứa từ gốc hoặc một dạng của từ (validator kiểm tra). Ưu tiên cụm đã có trong `note`.
- Câu mô tả là **dữ liệu của thẻ, không vẽ vào ảnh**. Web hiển thị chữ đè lên ảnh, nên đúng chính tả, sửa được mà không phải tạo lại ảnh, tìm kiếm được.

```json
"captions": { "vocabulary/wait/abc123.webp": "waiting for the bus" }
```

Chữ nằm ở góc dưới bên trái khung ảnh, nên đừng đặt chi tiết quan trọng ở đó.

## Kiểm tra trước khi tải lên

- Che câu mô tả đi, nhìn ảnh có đoán được nghĩa không?
- Bàn tay, khuôn mặt, đồ vật có bị méo không?
- Có chữ lạ hay logo vẽ sai không?
- Có bản đồ Việt Nam không? AI dễ vẽ sai đường bờ và đảo, nên đổi sang cảnh không có bản đồ.
- Câu mô tả có khớp với ảnh không?

## Quy trình

1. Tạo vào `library/drafts/` (không commit).
2. Duyệt.
3. `node scripts/add_images.mjs <từ> <ảnh> "câu mô tả"` để tải lên R2 và ghi vào `cards.json`.
4. Đồng bộ lên D1 theo [README](README.md).

Ảnh đã có từ trước được giữ nguyên, chỉ thay khi có yêu cầu.

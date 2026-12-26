# Chuẩn thẻ Library

`library/cards.json` là nguồn đúng duy nhất cho Library. Người dùng không tự thêm thẻ; thẻ mới được soạn vào file này, được duyệt, rồi mới đồng bộ lên D1.

## Một thẻ gồm gì

| Trường | Nội dung |
| --- | --- |
| `id` | Mã cố định của thẻ. Giữ nguyên khi sửa thẻ. |
| `word` | Từ gốc, viết thường (trừ tên riêng). |
| `pronunciation` | IPA giọng Mỹ, đặt giữa hai dấu `/`. |
| `meaning` | Nghĩa tiếng Việt ngắn, bắt buộc. Nhiều nghĩa thì ngăn bằng `;`. |
| `group` | Nhóm để chọn phạm vi luyện tập, lấy trong `GROUPS` của `scripts/validate_library.mjs`. |
| `synonyms`, `antonyms` | Từ đồng nghĩa và trái nghĩa. Chỉ ghi khi cặp rõ ràng, không thì để `[]`. |
| `topic` | `daily`, `greetings` (hiện là Conversation), `work`, `travel` hoặc `other`. |
| `images` | Tối đa 5 khóa ảnh trên R2. Ảnh đầu tiên là ảnh bìa. Chưa có ảnh thì để `[]`, web hiện ảnh tạm. |
| `captions` | Câu mô tả cho từng ảnh, gắn theo khóa ảnh: `{ "<khóa ảnh>": "waiting for the bus" }`. Web vẽ chữ lên ảnh. |
| `senses` | Các nghĩa: `pos`, `definition`, `examples`. |
| `forms` | Dạng biến đổi ngữ pháp, chia nhóm theo loại từ (xem bên dưới). Chỉ liệt kê. |
| `verbParts` | Quá khứ và quá khứ phân từ, bắt buộc khi có `forms.verb` (xem bên dưới). |
| `related` | Từ phái sinh: `word`, `pos`, `definition`, `example`. |
| `note` | Cụm từ đi kèm và cách dùng trong câu (xem bên dưới). Có thể để trống. |
| `seeAlso` | Các thẻ khác dễ nhầm hoặc liên quan. |

`pos` chỉ nhận: `noun`, `verb`, `adjective`, `adverb`, `preposition`, `conjunction`, `pronoun`, `interjection`, `determiner`.

## Ảnh

- Mỗi từ là một thư mục trên R2: `vocabulary/<từ>/`, ví dụ `vocabulary/empty/`. Cụm từ thì thay dấu cách bằng gạch nối.
- Mỗi thẻ có tối đa 5 ảnh. Thêm ảnh khi một ảnh không diễn tả hết các nghĩa.
- Ảnh tạo mới bằng AI: xem [generate-image-rule.md](generate-image-rule.md) (phong cách, nhân vật, địa điểm là gợi ý; bắt buộc không vẽ chú thích vào ảnh, 1200×800).
- Tên file là mã tính từ nội dung ảnh. Không ghi đè một khóa bằng ảnh khác, vì trình duyệt cache ảnh 1 năm.
- Thêm ảnh bằng script (tải lên R2 và ghi vào `cards.json`), rồi đồng bộ như bình thường:

  ```sh
  node scripts/add_images.mjs empty anh-1.webp anh-2.webp
  ```

- Muốn đổi ảnh bìa hoặc bỏ ảnh thì sửa mảng `images` trong `cards.json`.

## Dạng biến đổi

| Nhóm | Gồm | Ví dụ |
| --- | --- | --- |
| `verb` | Ngôi thứ ba số ít, quá khứ, quá khứ phân từ, V-ing | `empties`, `emptied`, `emptying` |
| `noun` | Số nhiều | `empties` |
| `adjective`, `adverb` | So sánh hơn, so sánh nhất | `emptier`, `emptiest` |

Thẻ có nhóm `verb` phải ghi thêm `verbParts`, ví dụ `{ "past": "took", "participle": "taken" }`. Hai cách viết thì ngăn bằng ` / ` (`was / were`). Mỗi cách viết phải có trong `forms.verb` hoặc chính là từ gốc.

Chỉ có nhóm khi thẻ có nghĩa thuộc loại từ đó. Một cách viết được xuất hiện ở hai nhóm. Từ không có biến đổi thì để `{}`.

## Note

Ghi từ này thường đi với gì trong câu: giới từ đi sau, động từ đi cùng, cụm từ cố định. Mỗi dòng một mục:

```
capable of + V-ing — có khả năng làm gì
```

- Bên trái dấu ` — ` là cụm tiếng Anh, phải chứa từ gốc hoặc một dạng trong `forms`. Bên phải là nghĩa tiếng Việt.
- Lưu ý chung không phải cụm từ thì viết thành một dòng riêng, không có dấu ` — `.
- Cụm bên trái được dùng để tìm kiếm: gõ *get home* sẽ ra thẻ `get`.

Với động từ thông dụng, note là chỗ tóm lại cách dùng hằng ngày, theo thứ tự:

1. Cách nói thường gặp của các dạng (nói tắt, *gonna*, *gotta*).
2. Mẫu câu (`to + V`, `V-ing`, `someone + V`).
3. Cụm đi kèm.
4. Lỗi dễ sai và cách phân biệt với từ gần nghĩa.

## Khi nào chung thẻ, khi nào tách thẻ

Câu hỏi quyết định: **biết từ gốc thì có đoán được nghĩa của từ kia không?**

| Trường hợp | Xử lý | Ví dụ |
| --- | --- | --- |
| Biến đổi ngữ pháp, nghĩa giữ nguyên | `forms` | `propose` → `proposes`, `proposed` |
| Từ phái sinh, đoán được nghĩa | `related` | `capable` → `capability` |
| Nghĩa đã đổi, không đoán được | Thẻ riêng | `hard` và `hardly`, `glass` và `glasses`, `build` và `building` |
| Cùng cách viết, nhiều nghĩa | Một thẻ, nhiều `senses` | `sentence`: câu văn, bản án, kết án |
| Động từ + giới từ, nghĩa vẫn đoán được | Một dòng trong `note` của động từ | *think about*, *get home* |
| Cụm động từ nghĩa mới | Thẻ riêng | *give up*, *look for* |

Cụm động từ tách được (*turn the light off*) vẫn được tính là chứa cụm *turn off*.

Phân từ dùng như tính từ (`proposed`) nằm ở `forms`, trừ khi nghĩa đã đổi.

## Quy tắc nội dung

- Mỗi `sense` là một nghĩa, có một loại từ và ít nhất một ví dụ.
- Chỉ ghi một loại từ khi **đúng cách viết đó** được dùng như vậy. `manual` không phải động từ.
- Mỗi thẻ có ít nhất 3 ví dụ.
- Danh sách động từ cần làm nằm ở `library/verbs.tsv`. Cột khung câu ví dụ trong sheet gốc không dùng, vì ghép máy ra câu sai.
- Mỗi ví dụ phải chứa từ gốc hoặc một dạng trong `forms`. Ví dụ của từ phái sinh phải chứa từ phái sinh đó.
- Tiếng Việt chỉ nằm ở `meaning` và `note`. Ví dụ để tiếng Anh, không kèm bản dịch, để học theo ngữ cảnh.
- `definition` viết bằng tiếng Anh đơn giản, không mở đầu bằng "Noun:" hay "Verb:".
- Ví dụ là câu tiếng Anh tự nhiên, không mở đầu bằng nhãn loại từ.

## Lọc và tìm kiếm

- Lọc theo loại từ chỉ xét `senses`. Từ phái sinh không tính: `capable` không hiện khi lọc danh từ dù có `capability`.
- Tìm kiếm phải ra thẻ khi gõ từ gốc, một dạng biến đổi hoặc một từ phái sinh.

## Từ được đề nghị

Người dùng ghi từ muốn học ở trang Word notes. Các ghi chú nằm trong bảng `word_notes` và không hiện trong Library. Xem danh sách trước khi soạn thẻ mới:

```sh
npx wrangler d1 execute english-cards-db --remote --command "SELECT word, sentence, created_at FROM word_notes ORDER BY created_at"
```

## Quy trình

1. Soạn hoặc sửa `library/cards.json`.
2. Chạy `node scripts/validate_library.mjs`. Phải không còn lỗi.
3. Chạy `node scripts/validate_library.mjs --review` để tạo `library/REVIEW.md`, rồi đọc duyệt.
4. Duyệt xong mới đồng bộ lên D1:

   ```sh
   node scripts/sync_library.mjs backups/sync.sql
   npx wrangler d1 export english-cards-db --remote --output backups/truoc-khi-dong-bo.sql
   npx wrangler d1 execute english-cards-db --remote --file backups/sync.sql
   ```

   Script chỉ thêm và cập nhật thẻ, không xóa. Không dùng `wrangler d1 migrations apply`: `0014`–`0019` đã được chạy tay mà không được ghi nhận, nên lệnh này sẽ chạy lại chúng.

Muốn duyệt riêng vài thẻ thì ghi từ sau `--review`: `node scripts/validate_library.mjs --review be have do`.

Validator bắt được lỗi cấu trúc: trùng từ, nghĩa thiếu ví dụ, ví dụ không chứa từ, thiếu quá khứ phân từ. Nó **không** bắt được lỗi ngữ pháp hay định nghĩa sai, nên vẫn phải đọc duyệt.

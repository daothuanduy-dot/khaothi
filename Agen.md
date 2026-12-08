# Yêu cầu nghiệp vụ cấu hình, tổ chức thi và nhập điểm

Cập nhật: 2026-10-21. Tài liệu ghi nhận trao đổi và yêu cầu của chủ dự án.

## Cập nhật triển khai — 2026-10-22

Đã triển khai mảng đầu tiên của cấu hình kỳ thi: hệ thống dùng hai loại kỳ thi là
**mặc định** và **theo môn**. Kỳ thi theo môn lập SBD riêng cho từng môn, bắt đầu
từ `0001` và sắp theo họ tên (tên → đệm → họ; cùng tên thì theo mã học sinh).
SBD này độc lập với SBD chung của kỳ thi mặc định. Migration triển khai là
[v0.1.125_subject_exam_sbd.sql](./sql/v0.1.125_subject_exam_sbd.sql).

## Cách sử dụng tài liệu

Trước khi cập nhật, bổ sung cấu hình kỳ thi, môn, lớp, nhóm, phòng, SBD, tài khoản,
phân công chấm, quản lý phách, nhập điểm hoặc tổng hợp kết quả, đọc tài liệu này
và [project_status.md](./project_status.md).
Đối chiếu mã nguồn thực tế, không coi yêu cầu trong tài liệu là chức năng đã hoàn thành.
Sau khi làm việc, cập nhật trạng thái, kết quả kiểm tra và các điểm còn cần xác định.
Yêu cầu mới nhất của chủ dự án được ưu tiên; cập nhật lại tài liệu khi có thay đổi.
Các quy tắc ghi là đã xác nhận dưới đây phải được sử dụng khi triển khai về sau,
không yêu cầu chủ dự án mô tả hoặc xác nhận lại. Chỉ làm rõ các điểm chưa chốt.

## 1. Trình tự nghiệp vụ đã xác nhận

1. Cấu hình kỳ thi, môn thi và phạm vi học sinh; với kỳ thi mặc định, thiết lập
   môn–lớp, hình thức thi và thuộc tính Tính điểm hoặc sao chép cấu hình.
2. Lập nhóm lớp, chọn thứ tự nhóm và tiêu chí sắp xếp học sinh.
3. Sắp xếp trong nhóm, chia phòng riêng từng nhóm và đánh SBD liên tục qua các nhóm.
   Sau khi có phòng và SBD, in danh sách gửi về lớp và danh sách niêm yết môn bắt buộc
   theo mục 15 để thông báo cho học sinh.
4. **Đánh phách bài thi trước khi nhập điểm theo phách. Không được bỏ qua bước này.**
5. Phân công bó bài đã đánh phách cho giáo viên hoặc nhóm môn, bảo đảm một bó/một người.
6. Nhập điểm theo phách hoặc theo lớp, áp dụng thời hạn và quy tắc điểm.
7. Theo dõi học sinh vắng, kiểm tra bổ sung và nhập điểm bổ sung theo môn.
8. Ghép điểm thành phần thành kết quả bài thi của từng môn.
9. Hiển thị kết quả, tính tổng, trung bình và xếp thứ hạng; dùng tổng điểm làm căn cứ
   cho kỳ tiếp theo.
10. Thống kê top 3, thống kê theo khối và xuất kết quả theo mẫu CSDL hoặc cho
    dự án Quản lý nề nếp.

Nhánh thi theo lớp sử dụng danh sách lớp để nhập điểm; không tự áp đặt thêm yêu cầu
đánh phách cho nhánh này khi chưa có yêu cầu. Bước đánh phách bắt buộc nằm trước
luồng nhập điểm theo phách.

## 2. Loại kỳ thi và cấu hình môn

Phân biệt **môn lựa chọn** (loại môn) với **kỳ thi theo môn** (loại kỳ thi).

| Chức năng | Kỳ thi mặc định | Kỳ thi theo môn |
|---|---|---|
| Thêm, sửa, xóa và cấu hình môn tại giao diện này | Có | Không có cụm chức năng này |
| Gán môn cho cả lớp và chọn hình thức thi theo môn–lớp | Có | Không áp dụng |
| Chọn thuộc tính Tính điểm cho môn | Có | Tổng hợp từ tất cả bài thi, trừ môn vắng |
| Sao chép cấu hình kỳ trước | Có | Không có |

Mỗi môn trong cấu hình kỳ thi mặc định có tên, mã môn, loại bắt buộc/lựa chọn,
thuộc tính Tính điểm, lựa chọn có/không có tự luận, danh sách lớp và hình thức thi
cho từng lớp.
Môn không được chọn Tính điểm vẫn có bài thi và kết quả riêng.

### Điểm thành phần của môn

- Khi tạo môn ở kỳ thi mặc định, có lựa chọn **có tự luận / không có tự luận**.
- Môn Tiếng Anh có thể có đến ba đầu điểm: **trắc nghiệm, tự luận, nói**.
- Không bắt buộc mọi môn có đủ ba thành phần; cấu hình phải phản ánh thành phần
  thực tế. Không ép môn không có tự luận đi qua luồng đánh phách tự luận.
- Ghép các thành phần về một kết quả bài thi/môn/học sinh/kỳ/đợt; các thành phần
  không phải các môn độc lập và không làm tăng mẫu số tính trung bình các môn.
- Chưa chốt công thức ghép, trọng số, thang điểm từng thành phần, cách xử lý thiếu
  thành phần và cách nhập điểm nói. Không tự mặc định cộng thẳng hoặc lấy trung bình.
- Sao chép cấu hình phải bao gồm thuộc tính thành phần của môn đã thiết lập.

Trong kỳ thi theo môn, không giới hạn đăng ký môn theo danh sách môn đã gán cho lớp
hoặc môn học sinh đang học. Đây là yêu cầu nghiệp vụ chủ dự án đã xác nhận;
tài liệu này không phải kết quả thẩm định văn bản pháp luật.

## 3. Gán lớp, hình thức thi và sao chép cấu hình

- Gán môn cho lớp áp dụng **toàn bộ học sinh của lớp**, kể cả môn thuộc loại lựa chọn.
- Mỗi học sinh thuộc phạm vi được gán phải được theo dõi kết quả môn đó.
- Mỗi cặp môn–lớp chọn thi chia phòng hoặc thi theo lớp.
- Ví dụ Vật lý: A1–A6 chia phòng, A7–A12 thi tại lớp. Một lớp có thể dùng hình thức
  khác nhau ở các môn khác nhau.
- Xếp phòng môn nào tự lấy học sinh của những lớp được gán thi chia phòng môn đó;
  không đưa học sinh được gán thi tại lớp vào danh sách chia phòng môn đó.
- Các cặp môn–lớp thi tại lớp đi vào luồng chọn khối, lớp, danh sách học sinh để nhập điểm.
- Sao chép cấu hình chỉ có ở kỳ thi mặc định: sao chép thiết lập môn, lớp và mọi
  thuộc tính cấu hình tại giao diện này, không sao chép điểm hoặc kết quả kỳ trước.
- Sao chép cấu hình và lấy tổng điểm kỳ trước để sắp xếp là hai thao tác riêng.

## 4. Nhóm lớp, xếp phòng và số báo danh

- Một nhóm gồm một hoặc nhiều lớp; quản trị quy định thứ tự nhóm.
- Gộp học sinh trong từng nhóm rồi sắp theo tiêu chí đã chọn: tên → đệm → họ,
  hoặc tổng điểm kỳ thi trước. Không dùng trung bình để thay cho tổng điểm.
- Khi tổng điểm bằng nhau, dùng tên → đệm → họ để sắp thứ hạng.
- Sau sắp xếp trong nhóm, chia phòng và đánh SBD theo thứ tự danh sách.
- **Không để học sinh của hai nhóm ngồi chung một phòng**, kể cả phòng cuối nhóm
  trước chưa đủ chỗ. Nhóm sau bắt đầu ở phòng riêng.
- SBD liên tục: đánh hết nhóm trước rồi đến nhóm sau, không bắt đầu lại hoặc tạo
  khoảng trống SBD chỉ vì nhóm trước còn ghế trống.
- Ví dụ 24 học sinh/phòng: nhóm 1 có 50 em dùng ba phòng (24,24,2), SBD 0001–0050;
  nhóm 2 có 30 em dùng hai phòng mới (24,6), SBD 0051–0080.
- Yêu cầu cần triển khai tiếp tại tab **Quản lý SBD** cho kỳ thi toàn trường: cấu hình đầu SBD
  riêng theo từng khối (10, 11, 12 hoặc đầu số do quản trị nhập) và chọn quy tắc xếp số cho
  từng khối. Chưa thay đổi cơ chế cấp SBD hiện tại cho đến khi triển khai riêng mảng này.
- Không gán một lớp trùng vào nhiều nhóm trong cùng phương án.
- Cần chốt chiều sắp theo tổng điểm, xử lý trùng toàn bộ họ tên và học sinh không có
  kết quả kỳ trước. Không yêu cầu xác nhận lại việc dùng tổng thay vì trung bình.

## 5. Tài khoản và phạm vi nhập điểm

Điều chỉnh đã xác nhận: tài khoản và nhóm giáo viên tồn tại độc lập với kỳ thi.
Không có bước cấp/thu hồi quyền nhập cả kỳ thi cho từng tài khoản. Quản trị lưu
vai trò/môn và nhóm dùng chung; khi giao chấm chọn giáo viên hoặc nhóm cùng môn
cho bài/túi bài cụ thể. Quyền nhập phải theo phân công thực tế, không tự mở các
túi chưa giao. Nội dung này thay thế luồng cấp quyền kỳ thi riêng mô tả trước đây.

Yêu cầu bổ sung: quản trị có chức năng thêm, sửa, xóa tài khoản. Đã triển khai mã
giao diện và Edge Function manage-exam-accounts (ảnh người dùng đã xác nhận deploy). Tạo email/mật khẩu/họ
tên, sửa thông tin hoặc mật khẩu, xóa tài khoản không có ràng buộc lịch sử; chặn tự
xóa. Không xóa điểm/nhật ký để xóa tài khoản. Sau tạo lưu vai trò/môn độc lập;
quyền nhập theo phân công bài thực tế, không cấp quyền kỳ thi riêng. Khóa quản trị
chỉ dùng phía máy chủ.
Admin có nút mở khu vực nhập điểm để xem giao diện và quay về quản lý; không giả
lập giáo viên hoặc bỏ kiểm tra quyền ghi. Đăng nhập tài khoản giáo viên đã phân công
để nhập điểm thực tế. Xem [hướng dẫn triển khai](./docs/DEPLOY_account_admin.md).

Đã triển khai bước đầu giao diện đăng nhập giáo viên: email/mật khẩu và Google,
hiện/ẩn mật khẩu, trạng thái xử lý, thông báo lỗi tiếng Việt. Vai trò lấy từ máy chủ:
giáo viên vào khu vực nhập điểm hiện có, admin vào quản lý; tài khoản chưa có quyền
được thông báo liên hệ quản trị. Người dùng không tự chọn quyền hoặc môn lúc đăng nhập.
Đây chưa phải triển khai đầy đủ các luồng nhập điểm mô tả bên dưới.

- Mỗi giáo viên có tài khoản riêng, môn dạy riêng do quản trị thiết lập.
- Sau đăng nhập, giáo viên chọn kỳ, đợt thi và cách nhập điểm phù hợp.
- Có hai cách nhập: theo bài thi/phách và theo lớp.
- Hai cách này phục vụ các nhóm học sinh có cách tổ chức thi khác nhau trong cùng môn.
  Ví dụ môn Vật lý: A1–A6 thi theo phân phòng, A7–A12 thi tại lớp.
- Nhập theo lớp có lựa chọn khối, lớp và danh sách học sinh tương ứng.
- Mỗi kết quả ứng với một bài tự luận / môn / học sinh trong kỳ, đợt thi tương ứng.
  Không tạo hai kết quả độc lập cho cùng một bài chỉ vì có hai cách nhập.

## 6. Đánh phách, phân công và tính nguyên vẹn của bó bài

- Bài thi thuộc luồng nhập theo phách phải được đánh phách trước khi giao bó và nhập.
- Đối chiếu cơ chế đánh phách hiện có khi triển khai; tài liệu chưa xác nhận chức năng
  đánh phách hiện tại đáp ứng toàn bộ quy trình mới.

- **Một bó bài chỉ giao cho một giáo viên. Không giao cùng một bó cho hai người.**
- Phải bảo đảm tính nguyên vẹn của bó bài khi nhập điểm; không chia các dòng của
  cùng bó cho nhiều giáo viên nhập.
- Quản trị có thể chọn giáo viên cụ thể hoặc giao cho nhóm môn tại Quản lý phách.
- Giao cho nhóm môn không có nghĩa là cho phép nhiều thành viên cùng nhập một bó.
  Khi bó đã có người nhận phụ trách, những thành viên khác không được nhận/nhập bó đó.
- Yêu cầu ban đầu: với nhóm môn, đầu phách đã có người khác nhập thì người dùng
  không chọn được đầu phách đó.
- Giao diện có danh sách đầu phách tương ứng với bó bài đã đánh phách; chọn đầu phách
  rồi nhập theo thứ tự từ bài đầu đến hết.
- Không mặc nhiên coi một đầu phách luôn tương đương một bó trong dữ liệu hiện có;
  phải kiểm tra cách xác định bó khi triển khai.
- Ví dụ giải thích trước đây “hai người cùng được giao một bó rồi ai lưu trước giữ
  quyền” không phải quy tắc được chấp nhận. Quy tắc cuối cùng là một bó/một người.
- Cần xác định thêm cơ chế nhận bó từ nhóm, thời điểm xác lập người phụ trách và
  quy trình quản trị chuyển giao bó. Không tự chốt rằng lưu điểm đầu tiên mới giữ quyền.

## 7. Nhập nhanh và quy tắc điểm

Các ví dụ đã được chủ dự án xác nhận:

| Chuỗi nhập | Điểm hiển thị chuẩn hóa |
|---|---|
| `10` | `10,00` |
| `7` | `7,00` |
| `45` | `4,50` |
| `075` | `0,75` |
| `75` | `7,50` |

- Điểm được chuyển thành giá trị số và hiển thị hai chữ số sau dấu phẩy.
- Giữ chuỗi nhập ban đầu để phân biệt số 0 đứng đầu; không chuyển `075` thành `75`
  trước khi giải mã cách nhập nhanh.
- Không áp dụng quy tắc chia 10 cho mọi đầu vào.
- Giá trị sau chuyển đổi phải tuân thủ thang điểm, bước điểm và ràng buộc quản trị
  thiết lập trên giao diện Quản lý phách.
- Quy tắc cho các chuỗi chưa được nêu và cách xử lý cấu hình độ chính xác khác hai
  chữ số cần được xác định khi thiết kế; không tự suy diễn hoặc làm tròn điểm sai quy tắc.

## 8. Không bài và điền điểm mặc định

- Có cột “Không bài”, mỗi dòng có ô đánh dấu khi phách không có bài.
- Cần phân biệt “Không bài”, điểm 0 và chưa nhập; cách lưu cụ thể chưa triển khai.
- Có nút chọn/điền điểm mặc định để điền nhanh, sau đó giáo viên sửa các bài có điểm khác.
- Chưa chốt việc điền mặc định chỉ áp dụng ô trống hay được ghi đè điểm đã nhập,
  cũng như phạm vi áp dụng trong màn hình nhập theo lớp.

## 9. Thời hạn

- Có giới hạn nhập điểm từ ngày đến ngày.
- Quản trị thiết lập và điều chỉnh thời hạn trên giao diện.
- Thiết kế cần bảo đảm việc lưu/sửa tuân thủ thời hạn.
- Phạm vi thời hạn theo kỳ/đợt, môn hay nhóm và giờ bắt đầu/kết thúc cụ thể chưa chốt.

## 10. Nhập điểm môn vắng

- Học sinh báo vắng vẫn phải kiểm tra bổ sung và được nhập điểm bổ sung.
- Giao diện nhập điểm hiển thị danh sách học sinh vắng của kỳ/đợt đang chọn.
- Giáo viên chỉ thấy học sinh vắng môn mình dạy và chỉ được nhập điểm môn đó;
  không được thấy danh sách vắng môn khác. Áp dụng cả quyền đọc và quyền ghi dữ liệu.
- Học sinh vắng nhiều môn xuất hiện trong danh sách riêng của từng môn tương ứng.
- Phân biệt chưa có điểm bổ sung và đã nhập điểm bổ sung.
- Điểm bổ sung gắn với đúng bài/môn/học sinh/kỳ/đợt, không tạo bài độc lập trùng kết quả.
- **Điểm của môn vắng không tham gia tổng và trung bình, kể cả sau khi đã nhập điểm
  kiểm tra bổ sung.** Đây là quy tắc chủ dự án đã xác nhận rõ, không còn là câu hỏi mở.
- Lưu được lịch sử/trạng thái vắng để việc bổ sung điểm không vô tình đưa môn đó
  trở lại phạm vi tổng hợp.

## 11. Tổng điểm, trung bình và xếp thứ hạng

- Kỳ thi mặc định: xét các môn được đánh dấu Tính điểm.
- Kỳ thi theo môn: xét tất cả bài thi của học sinh.
- Trong cả hai loại kỳ thi, loại môn vắng khỏi tổng và mẫu số tính trung bình,
  bao gồm cả điểm bổ sung của môn vắng.
- Nếu thiếu bài một môn, vẫn tính tổng và trung bình trên các môn có kết quả
  thuộc phạm vi tính điểm; không tự chuyển thiếu bài thành điểm 0.
- Tổng = tổng điểm các môn hợp lệ; trung bình = tổng / số môn hợp lệ có kết quả.
  Điểm 0 thực sự vẫn là kết quả và được tính vào số môn.
- Ví dụ Toán 8, Văn 7, Lý vắng: tổng 15, trung bình 7,50 trên hai môn.
  Sau khi nhập điểm bổ sung Lý, tổng vẫn 15 và trung bình vẫn 7,50.
- Dùng **tổng điểm**, không dùng trung bình, để xếp hạng theo điểm và làm căn cứ
  xếp phòng/SBD kỳ tiếp theo. Khi bằng tổng, xét tên → đệm → họ.
- Chưa chốt cách hiển thị khi không có môn hợp lệ (mẫu số 0), độ chính xác làm tròn
  tổng/trung bình và cách chọn kỳ trước. Không tự gán các trường hợp này thành điểm 0.

## 12. Hiển thị kết quả sau ghép điểm

Có hai phạm vi lựa chọn:

1. **Những môn được chọn Tính điểm**, lọc theo khối và lớp.
2. **Tất cả môn được gán**, gồm cả môn không tham gia tổng/trung bình.

Trong phạm vi những môn Tính điểm, có hai chế độ:

- **Tổng điểm bài thi:** hiển thị kết quả đã ghép của từng môn.
- **Điểm chi tiết:** hiển thị đầy đủ các điểm thành phần của bài thi, kết quả ghép,
  tổng điểm các môn, điểm trung bình, thứ hạng của học sinh trong nhóm và trong lớp.

Phân biệt tổng điểm bài thi của một môn với tổng điểm các môn của học sinh.
Chuyển sang hiển thị tất cả môn không tự thay đổi phạm vi tính tổng/trung bình.
Điểm bổ sung môn vắng vẫn có thể hiển thị nhưng luôn bị loại khỏi tổng/trung bình
theo mục 10–11. Xếp hạng học sinh theo tổng điểm, bằng tổng xét tên → đệm → họ.

## 13. Xuất kết quả vào mẫu Excel CSDL theo môn

- Hỗ trợ bốn đợt: **Giữa HKI, Cuối HKI, Giữa HKII, Cuối HKII**.
- Ghi kết quả môn đã ghép vào đúng cột đợt kiểm tra, đúng môn, khối, lớp, năm học
  và học kỳ của tệp mẫu.
- **Đối chiếu bằng mã định danh học sinh**, không ghép theo vị trí dòng, SBD hoặc
  chỉ theo họ tên. Giữ mã dưới dạng chuỗi để không mất số 0 đầu.
- Bảo toàn cấu trúc, trang tính, thông tin học sinh, định dạng và các cột không
  thuộc đợt cần xuất; xuất thành tệp kết quả, không sửa trực tiếp mẫu nguồn.
- Phát hiện mã trùng, mã thiếu, không tìm thấy hoặc sai lớp/môn; báo các dòng không
  thể đối chiếu, không âm thầm ghi vào học sinh khác.
- Các khối khác dùng mẫu tương tự nhưng tên tương ứng thay đổi; đọc cấu trúc/tiêu đề
  thực tế, không cố định tên khối 12 hoặc vị trí cột cho mọi mẫu tương lai.
- Danh mục 10 mẫu và cấu trúc đã kiểm tra được ghi tại
  [docs/score-export-requirements.md](./docs/score-export-requirements.md).
- Chưa chốt quy tắc xuất điểm bổ sung môn vắng vào mẫu CSDL, xử lý ô đã có điểm,
  làm tròn theo mẫu và dữ liệu thiếu. Việc loại điểm bổ sung khỏi tổng/trung bình
  đã chốt, nhưng không đồng nghĩa tự loại khỏi kết quả môn cần xuất.

## 14. Thống kê và xuất cho Quản lý nề nếp

- Có thống kê **top 3 học sinh có điểm thi cao nhất**. Cơ sở xếp hạng học sinh là
  tổng điểm theo mục 11; cần chốt phạm vi top 3 (khối/nhóm/lớp hoặc theo từng môn).
- Có thống kê theo khối theo ảnh mẫu: dòng lớp, điểm trung bình từng môn và thứ
  hạng môn (XT), tổng, TB, xếp thứ theo ban, tăng/giảm và xếp hạng kỳ đối chiếu;
  các lớp được trình bày thành các khối nhóm, có dòng ĐTB.
- Ảnh có dòng tên dưới lớp và dưới điểm môn; cần xác nhận nguồn và ý nghĩa các
  tên này trước khi triển khai, không mặc định đó là học sinh top 3.
- Không mặc định “ban” trong ảnh chính là nhóm xếp phòng. Cần chốt ánh xạ, phạm vi
  xếp hạng môn/lớp, công thức tổng/TB lớp, ĐTB khối, kỳ so sánh và tăng/giảm.
  Phân biệt thống kê lớp trong ảnh với xếp hạng cá nhân học sinh.
- Xuất **file điểm toàn khối** phục vụ dự án Quản lý nề nếp: tất cả môn, tổng điểm,
  trung bình, xếp hạng trong nhóm, xếp hạng trong lớp.
- Dữ liệu cần nhận diện được học sinh bằng mã định danh, họ tên, lớp, khối, nhóm,
  kỳ/đợt và năm học; cấu trúc cột nhận cụ thể của dự án đích chưa được cung cấp.
- Không tự thay đổi cách tính tổng vì file hiển thị tất cả môn.
- Đây là yêu cầu xuất tệp, chưa phải yêu cầu đồng bộ hoặc gửi dữ liệu trực tiếp
  sang dự án Quản lý nề nếp.

## 15. Biểu mẫu thông báo phòng thi và niêm yết

Bổ sung hai lựa chọn riêng trong mục **Biểu mẫu và danh sách**, theo kỳ thi và
đợt thi đang chọn. Dùng thông tin tiêu đề biểu mẫu đã khai báo cho kỳ thi.
Ảnh tham chiếu hiện có các lựa chọn Danh sách niêm yết, PTB bắt buộc, PTB lựa chọn,
PTB theo lớp, SBD và môn lựa chọn; cần đối chiếu chức năng thực tế khi triển khai,
không coi các mục có sẵn đã đáp ứng hai yêu cầu mới chỉ vì tên gần giống.

### 15.1. Danh sách thông tin dự thi gửi về lớp

- Mục đích: in theo từng lớp, chuyển về lớp để học sinh biết SBD và phòng thi.
- Các cột bắt buộc theo yêu cầu:

| SBD | Họ và tên | Ngày sinh | Phòng thi môn bắt buộc | Phòng thi môn lựa chọn | Ghi chú |
|---|---|---|---|---|---|

- Danh sách tập hợp học sinh theo lớp học, không theo phòng thi; tiêu đề thể hiện
  lớp và kỳ thi, **không hiển thị dòng Đợt** trên bản Excel hoặc in/PDF.
  Vẫn lọc dữ liệu theo đợt đang chọn. Mỗi lớp có phần in riêng, không trộn học sinh các lớp.
- Nếu Toán và Ngữ văn cùng phòng, gộp thành **Toán/Ngữ văn: P01** (theo số phòng
  thực tế). Nếu dữ liệu hai môn khác phòng thì giữ riêng để không thông báo sai.
- Hai nhóm cột phòng phải chỉ rõ môn tương ứng khi học sinh có nhiều môn/phòng
  khác nhau. Có thể dùng cột con theo môn hoặc ghi rõ môn–phòng; bố cục cụ thể
  sẽ chọn khi triển khai, không gộp thành một số phòng gây hiểu nhầm.
- Lấy SBD và phòng từ phương án đã xếp của đúng kỳ/đợt; không sinh lại SBD khi in.
- Với môn thi tại lớp, thể hiện thi tại lớp theo cấu hình thực tế; không tự gán
  phòng chia phòng. Phân biệt chưa xếp phòng với không dự thi môn đó.

### 15.2. Danh sách niêm yết môn thi bắt buộc

- Bổ sung biểu mẫu **Danh sách niêm yết môn bắt buộc**, tách biệt với PTB bắt buộc
  và các danh sách môn lựa chọn.
- Điều chỉnh đã xác nhận: tiêu đề chỉ có tên kỳ thi, tên biểu mẫu và PHÒNG;
  bỏ Đợt và dòng Môn: Toán/Ngữ văn. Vẫn lấy dữ liệu theo đợt đang chọn.
- In một danh sách cho mỗi phòng bắt buộc, gộp thí sinh trùng giữa các môn cùng
  phòng; cột Môn thi trong bảng giữ các môn thực tế của từng học sinh.
- Nội dung lấy đúng học sinh, SBD và phân phòng của môn bắt buộc trong kỳ/đợt đã chọn.
- Không dùng danh sách môn lựa chọn thay thế hoặc tự suy ra phòng môn bắt buộc
  từ phòng của môn lựa chọn.
- Yêu cầu có biểu mẫu đã được xác nhận; bộ cột, việc in riêng từng môn/phòng hay
  gộp các môn cùng phương án chưa được người dùng chỉ định. Khi triển khai, đối chiếu
  mẫu niêm yết hiện có và làm rõ phần bố cục còn thiếu, không tự ghi thành quy tắc đã chốt.

### 15.3. Kiểm tra khi triển khai

- Đúng kỳ/đợt, lớp, môn, SBD và phòng; không bỏ sót hoặc lặp học sinh.
- Mẫu gửi lớp thể hiện được trường hợp các môn có phòng khác nhau và môn thi tại lớp.
- In nhiều lớp không trộn danh sách; tiêu đề cột lặp trên trang tiếp theo nếu nhiều trang.
- Mẫu niêm yết môn bắt buộc không lẫn môn lựa chọn; dữ liệu in khớp phương án xếp phòng.
- Đã triển khai hai lựa chọn trong mã nguồn ngày 2026-10-21, hỗ trợ Excel và In/lưu PDF.
  Mẫu gửi lớp tái sử dụng bảng phòng theo lớp (có thêm STT và giới tính).
  Niêm yết bắt buộc in riêng theo phòng, các cột STT, SBD, họ tên, ngày sinh,
  lớp, môn thi, ghi chú. Phân loại môn lấy từ cấu hình đợt và phương án chính thức.
- Chưa xác nhận triển khai lên GitHub Pages hoặc thử in với dữ liệu production.
  Luồng thi tại lớp mới mô tả ở các mục trước chưa triển khai; mẫu hiện dùng
  phân phòng chính thức đang có, hiển thị “Chưa phân phòng” khi không có dữ liệu.

## 16. Phạm vi được phép ở lần ghi nhận này

Yêu cầu thao tác in đã bổ sung: In/lưu PDF sử dụng khung in ẩn ngay trong trang,
không mở tab/cửa sổ phụ. Vẫn hiển thị hộp thoại in hệ thống để chọn máy in hoặc
lưu PDF. Áp dụng cho biểu mẫu, danh sách xếp phòng và danh sách môn lựa chọn.

Các yêu cầu được lưu để triển khai theo từng phần. Ngày 2026-10-21 chủ dự án đã
yêu cầu triển khai ngay hai biểu mẫu ở mục 15; phần này đã sửa mã và kiểm thử.
Các chức năng khác không vì vậy được coi là đã hoàn thành. Xem
[project_status.md](./project_status.md) để biết trạng thái và giới hạn kiểm chứng.

## Phân hệ Chấm trắc nghiệm Web — G1-01 (v0.1.393-omr.1)
- Tab OMR độc lập với kỳ thi chung. Hai chế độ: theo kỳ thi/môn thi hoặc độc lập; không tự đồng bộ phiên độc lập.
- Hồ sơ có nhiều phiên và đợt bổ sung; chấm bài mới, hợp nhất điểm có hiệu lực, không ghi đè điểm cũ tự động. Kiểm tra bù theo nghiệp vụ hiện hành. Bảo vệ phúc khảo, thành phần khác, vi phạm và công bố.
- Bright Education: xanh dương #2563EB, xanh ngọc #0E7490, cam điểm nhấn #D97706; CSS riêng, icon nhất quán, bố cục responsive. Nghiệm thu trực quan bằng ảnh render thực tế và kiểm thử nghiệp vụ.
- G1-01 chỉ khung giao diện quản trị; chưa lưu hồ sơ, nhận dạng, chấm, phân công hoặc đồng bộ. Cán bộ không được cấp quyền OMR qua UI trước khi G1-02 có RPC phân quyền. Không sửa SQL hiện hành.
- Tham chiếu docs/OMR_SPECIFICATION.md và docs/OMR_UI_VISUAL_CONTRACT.md.

## OMR Web — G1-02A (v0.1.394-omr.2a)
Kế thừa giao diện G1-01 đã được xác nhận. Hồ sơ là phạm vi thống nhất kết quả; một hồ sơ liên kết kỳ thi/môn (đích TN thông thường, chưa hỗ trợ định tuyến thành phần linh hoạt), hoặc độc lập. Phiên chính và đợt ban đầu được tạo cùng hồ sơ; đợt bổ sung ghi lý do, không ghi điểm. Mọi đợt thuộc cùng phạm vi kết quả, không phân biệt điểm khi sử dụng chính thức sau này. G1-02A chỉ quản trị metadata qua RPC, chưa phân quyền cán bộ; schema nội bộ không cấp quyền trực tiếp. Không tác động dữ liệu điểm; chưa kích hoạt nhận dạng/chấm/đồng bộ. Cần nghiệm thu migration trên staging trước khi dùng thật. G1-02B/C tiếp tục sửa/lưu trữ hồ sơ, nhiều phiên, phân công và bảo mật theo phạm vi.

## OMR G1-02B — Đợt chấm, môn thi và nhóm chấm
- Đợt chấm tương ứng một kỳ thi/kỳ kiểm tra hoặc đợt độc lập; nhiều môn, mỗi môn nhiều nhóm sử dụng bộ đề/đáp án riêng. Mã đề chỉ có ý nghĩa trong nhóm và phiên bản đáp án. Các lần tiếp nhận bổ sung thuộc nhóm, kết quả cuối cùng tổng hợp theo môn, không tính trùng học sinh.
- Giao diện dùng “Chức năng”, “Đợt chấm”, “Môn thi”, “Nhóm chấm”; không dùng “Hồ sơ chấm”. Giữ Bright Education đã duyệt.
- Kế thừa môn theo lớp/đăng ký học sinh; số liệu dự kiến chưa phải danh sách phân nhóm đã chốt. Không tự suy diễn nhóm khi thiếu hình thức; dữ liệu cũ giữ ID và đánh dấu chưa phân loại.
- OMR không thay đổi bảng kết quả kỳ thi hiện hành khi cài đặt, nâng cấp, nhận dạng/chấm thử. Chỉ đồng bộ ở G6 sau xem trước, duyệt và xác nhận; mặc định bổ sung điểm còn thiếu, bảo vệ phúc khảo/công bố/vi phạm. Kiểm tra trước/sau migration và hồi quy trên staging.


## G1-02C1 – Quản lý vòng đời đợt chấm độc lập
- Đợt chấm độc lập: thêm, sửa, xóa; môn và nhóm độc lập tương tự.
- Chỉ quản trị; xem trước phạm vi xóa, xác nhận XÓA, kiểm tra fingerprint trong giao dịch. Lưu nhật ký độc lập.
- Không sửa bảng nghiệp vụ khảo thí; không xóa kỳ thi, điểm, tài khoản hoặc mẫu dùng chung. Bản này chưa cho phép xóa đợt liên kết.
- Chặn xóa khi schema OMR có bảng mới chưa được kiểm kê. Danh sách học sinh, phân quyền cán bộ và che mã hóa tiếp tục ở G1-02C2.


### OMR v0.1.394-omr.2c.1a – Danh sách môn thi
Hiển thị toàn bộ môn trong đợt chấm, số nhóm, mở và (chấm độc lập) sửa/xóa theo từng dòng. Tái sử dụng RPC G1-02B và G1-02C1 fix01; không sửa CSDL khảo thí.


### G1-02C2a – Danh sách tham chiếu theo môn
RPC chỉ đọc, quyền quản trị; giữ SBD riêng theo môn đối với subject, không suy diễn nhóm chấm hoặc phòng thi. Hiển thị vắng và SBD thiếu/trùng; không tự gán kiểm tra bù. Chưa lưu danh sách độc lập hoặc chốt phân nhóm. Không thêm bảng để giữ tương thích xóa hiện hành.


### OMR G1-02C2b.1
- Loại đợt và kỳ thi liên kết chọn ngay trong biểu mẫu tạo đợt; năm học độc lập được lưu riêng.
- Đợt độc lập mới tự khởi tạo danh mục 9 môn OMR chuẩn theo lựa chọn; Toán bắt buộc trong mô hình 2+2; Văn không chấm OMR. Đợt linh hoạt có thể chọn tập con.
- Đợt liên kết lấy môn thực tế có cấu hình trắc nghiệm và đối tượng dự thi; không tạo Văn. Giữ nguyên môn cũ, không tự ánh xạ tên tùy biến.
- Chưa triển khai lưu danh sách học sinh độc lập hoặc chốt nhóm; không ghi dữ liệu khảo thí.


## OMR 2c.2b.1a – Danh mục môn liên kết
- Môn và danh sách dự thi kế thừa từ đăng ký/cấu hình lớp; không bắt buộc cấu hình điểm để xem danh sách. Loại VAN và môn xác định tự luận. Không giới hạn danh mục liên kết 9 môn. Thiếu cấu hình điểm chỉ được đối chiếu, không đồng bộ điểm.
- Cập nhật từ kỳ thi chỉ bổ sung môn còn thiếu, không xóa/đổi nhóm hoặc thay đổi dữ liệu khảo thí. Hình thức chưa xác định giữ chưa phân loại.


### OMR – Nhóm chấm theo bộ đề (v0.1.394-omr.2c.2b.1b)
- Hình thức thi chỉ tham khảo, không bắt buộc phân loại. Môn mới mặc định một Nhóm chung.
- Không tự đổi hoặc gộp nhóm cũ; cùng môn nhưng khác đề/đáp án/biểu điểm thì tách nhóm.
- Danh sách theo môn hiển thị tiến độ; dấu — khi chưa có dữ liệu. Chưa lưu phân nhóm từng học sinh; không coi nhãn mặc định là phân công đã chốt.
- Bảo toàn kết quả khảo thí; không sửa các bảng điểm.


### OMR v0.1.394-omr.2c.2b.2
- Nhóm duy nhất chưa phân loại hiển thị Nhóm chung, không đổi ID hoặc tên lưu trữ. Danh mục ngoại ngữ lấy theo js/rooming.js (N1–N7).
- Danh sách độc lập nhập tập trung theo đợt, môn dự thi tham chiếu ID môn OMR; Excel 2+2 hoặc khai báo môn dự thi linh hoạt. Không sửa kỳ thi gốc.
- Chưa lưu phân nhóm từng học sinh, chưa cho chấm/đồng bộ.


### OMR 2c.2b.2a – Mã môn Excel
- Chuẩn hóa mã môn Excel theo danh mục khảo thí, ánh xạ tên cũ KS12 sang mã chuẩn ở giao diện; giữ nguyên UUID và mã lưu trữ. Không tự gộp môn trùng mã chuẩn; từ chối xuất/nhập mơ hồ. Môn tùy chỉnh chưa nhận diện giữ nguyên mã.


### OMR 0.1.394-omr.2c.2b.2b — Danh mục ngoại ngữ và mẫu nhập
- Cho phép N1–N7 trong đợt độc lập; mặc định vẫn chọn 9 môn như trước. Không tự thêm vào đợt cũ.
- File mẫu gồm Danh sach (trống), Mon thi (đầy đủ mã và trạng thái), Huong dan, Vi du. Không nhập dữ liệu ví dụ.
- Phân biệt môn chưa có trong đợt, mã không hợp lệ và mã trùng. Không thay đổi mã/ID cũ hoặc dữ liệu khảo thí.


## OMR 2c.3 – Phân nhóm và phân công nhanh
- Mặc định nhóm chung; phân nhóm theo học sinh hoặc lọc lớp, lưu theo đúng môn; không sửa kỳ thi.
- Cán bộ chấm có thể được phân công toàn đợt, môn hoặc nhóm. Chọn tất cả/bỏ chọn tất cả 8 quyền nghiệp vụ; không bao gồm quyền quản trị, thay đổi che mã hóa, mật khẩu xuất hoặc đồng bộ điểm. Phạm vi toàn đợt tự kế thừa môn/nhóm mới.
- Quyền được lưu phía máy chủ, danh sách phân công riêng của cán bộ chỉ trả về phạm vi và quyền, chưa trả ảnh, đáp án hoặc điểm.
- Không tác động kết quả kỳ thi đã tồn tại; nghiệm thu RLS/RPC thực tế trước triển khai.


### OMR v0.1.394-omr.2c.3.1 — Hiển thị phân công
- Danh sách chọn cán bộ và bảng phân công hiển thị họ tên, môn theo phân công hiện có, email. Thiếu họ tên hoặc môn phải ghi rõ, không suy đoán từ email.
- Phạm vi môn hiển thị tên chuẩn, kể cả mã ngoại ngữ và tên môn cũ đã biết; giữ nguyên ID, mã và quyền đã cấp.


## G2A – Mẫu phiếu và đáp án (2c.4a)
- Lưu bản nháp JSON theo đợt/môn/nhóm; phiên bản bất biến, quản trị viên duy nhất. Không kích hoạt chấm hoặc đồng bộ. Kiểm tra đầy đủ mẫu/che ảnh và quyền cán bộ ở bước sau.


### OMR 2c.4a.1 – Điều hướng theo chức năng
- Phân công, Danh sách học sinh, Mẫu phiếu, Đáp án có thẻ điều hướng riêng; chỉ hiện khu vực đang chọn. Danh sách đợt và danh sách học sinh mở theo yêu cầu.
- Giữ phạm vi đợt/môn/nhóm khi chuyển chức năng; cảnh báo trước khi bỏ bản nháp chưa lưu. Không thay đổi SQL, quyền hoặc dữ liệu khảo thí.


## OMR UI — chuẩn được duyệt 07/12/2026 (2c.4b)
- Sidebar trái trong phân hệ, breadcrumb và thẻ chức năng compact; duy nhất thẻ hiện hành có viền xanh #2563EB, nền #EFF6FF và dấu ✓ góc phải.
- Chỉ hiển thị workspace của chức năng đã chọn ngay dưới menu; giữ đợt/môn/nhóm; cảnh báo bản nháp chưa lưu.
- Tạo đợt và danh sách đợt mở theo yêu cầu. Bảng compact, lọc ngang, phân trang; responsive. Không tái áp đặt hình thức thi làm điều kiện chấm.
- Mọi bản sau đối chiếu ảnh render thực tế với mẫu duyệt, không sửa RPC/điểm/quyền ngoài phạm vi.


### G2B/C – 2c.4c (bản nháp)
- Danh sách dài dùng vùng cuộn nội bộ, tiêu đề bảng cố định, thanh thao tác và phân trang ngoài vùng cuộn. Áp dụng các phiên sau.
- Hiệu chỉnh tâm ô trên ảnh mẫu cục bộ đã căn chỉnh, nhập JSON Desktop, giữ đồng bộ metadata khối; chưa tạo mẫu mới từ ảnh trắng hay kiểm định góc/mặt nạ.
- Bảng cấu trúc đề, điểm từng câu, 5 mức phần II, đáp án theo mã đề; giữ JSON nâng cao và lưu phiên bản nháp qua RPC G2A. Chưa kích hoạt chấm.
- Không thay đổi điểm, phân quyền, cấu trúc CSDL.


### v0.1.394-omr.2c.4d – Thư viện mẫu phiếu
- Thêm/sửa/xóa (ẩn có lịch sử) mẫu theo tên dùng chung; tạo từ ảnh, không yêu cầu JSON trước; mẫu cũ nhập lại được. Lưu phiên bản độc lập, không ghi điểm; chọn mẫu lưu tham chiếu phiên bản và bản sao nháp trong nhóm.
- Vùng ảnh và danh sách cuộn riêng; giữ chuẩn Bright Education và trạng thái menu.
- Lưới thủ công hai tâm, chưa kiểm định định vị/che ảnh/nhận dạng. Không bật chấm chính thức. Chỉ admin.


### G2E – v0.1.394-omr.2c.4e (bản thử nghiệm)
- Mặc định khoanh vùng tìm tâm ô in; chỉ thêm lưới khi đủ ô xác định duy nhất và người dùng chấp nhận. Thủ công là phương án dự phòng.
- Tìm bốn mốc ứng viên, hỗ trợ nhấn gần mốc để bắt tâm; lưu vùng, tâm và patch. Không xoay/lật tự động.
- Kính lúp 4×, kiểm tra căn chỉnh cục bộ tối đa 10 ảnh/lần, chỉ chiếu lưới, không suy đoán đáp án. Không tự công nhận mẫu đã kiểm định hoặc cho phép chấm.
- Giữ nguyên RPC G2D, phân quyền và dữ liệu khảo thí. Vùng cuộn nội bộ; duy trì chuẩn Bright Education.
- Cần kiểm chứng tâm ô thực tế, hướng ảnh và kiểm định nhận dạng trước khi mở G3.

### G2E.1 – v0.1.394-omr.2c.4f (Advanced Marker Alignment)
- Tìm ứng viên khối đen toàn ảnh, xét tổ hợp bốn mốc theo hình học, độ đồng nhất kích thước, tỷ lệ và vị trí tương đối; không lấy độc lập mốc gần mép nhất. Từ chối các vị trí cạnh tranh gần điểm số.
- Cho phép chọn và sửa từng vị trí TL/TR/BR/BL bằng khoanh vùng hoặc bắt tâm; chỉ ghi khi chấp nhận đủ bốn mốc có hình học đúng. Không xóa lưới cũ khi sửa mốc.
- Khi có patch tham chiếu, dùng tỷ lệ hình dạng; kiểm tra vạch phụ đã cấu hình trong timing_strips sau phép chiếu. Chưa so khớp patch pixel đầy đủ, chưa tự phát hiện mốc phụ, chưa căn chỉnh cục bộ hoặc suy ra mốc thiếu.
- Giữ hướng ảnh; kiểm định sơ bộ, không kích hoạt chấm. Không thay đổi RPC, dữ liệu khảo thí hoặc phân quyền. Danh sách/vùng ảnh cuộn nội bộ.

### G2E.2 – v0.1.394-omr.2c.4g (Smart Bubble Grid)
- Giữ nguyên nhận diện mốc 2c.4f. Tìm tâm theo nhiều ngưỡng, bao gồm ô tô kín, ước lượng lưới hàng/cột và kiểm tra đường viền cục bộ. Không đọc giá trị đáp án từ độ đậm ở bước thiết lập.
- Hiển thị vòng cam cho tâm tìm lại hoặc vị trí còn thiếu; không cho chấp nhận khi thiếu tâm. Nếu đủ tâm nhưng có nghi vấn, yêu cầu xác nhận trực quan trước khi lưu bản nháp.
- SBD 10 hàng theo số chữ số; mã đề 3/4 cột; I 4 cột; II 4x2; III 12x4 với 43 vị trí hợp lệ theo cấu trúc hiện hành.
- Không sửa mẫu đã lưu tự động, không thay đổi SQL, không kích hoạt chấm. Giữ hướng ảnh và giao diện cuộn nội bộ.
- Kiểm thử DI chỉ là đếm ứng viên trên vùng tham chiếu chưa căn chỉnh, không phải tỷ lệ đúng. Cần ảnh gốc và tọa độ đối chứng để nghiệm thu.


### v0.1.394-omr.2c.4h (07/12/2026) – tâm ô in
- Tìm đường viền đa hướng trước khi dựng lưới; tinh chỉnh mỗi tâm theo bán kính chung, không dựa vào trọng tâm nét tô. Kiểm tra hàng/cột ngoài lưới và không cho phép ghi đè điều kiện complete. Giữ nguyên thuật toán mốc.
- Kiểm thử ảnh PL.13: 598/602 tâm ứng viên, 19/20 khối hoàn chỉnh; khối II câu 3 còn thiếu 4 ô, cần đối chiếu. Chưa đo sai số với tọa độ chuẩn độc lập; không kích hoạt chấm điểm.


### v0.1.394-omr.2c.4i – kiểm định mẫu, Excel và biểu điểm
- Nhận dạng thử cục bộ theo mẫu đang mở, không lưu bài/điểm; hiển thị SBD, mã đề, từng phần, ô trắng và nghi vấn; không tự xoay/lật. Bốn mốc không chứng minh hướng ảnh hay độ chính xác.
- Chỉ hiển thị biểu điểm phần có số câu > 0; phần I/III điểm mỗi câu đúng, phần II 5 mức 0–4 ý đúng; áp dụng nhanh toàn phần có xác nhận, chỉnh riêng từng câu, tổng điểm tính lại.
- Nhập Excel/dán bảng theo hàng hoặc cột, mã đề dạng chuỗi, không tự thêm số 0; xác nhận ghi đè mã đề; tệp mẫu có sheet hướng dẫn và ví dụ riêng. Dữ liệu nhập chỉ là bản nháp.
- Giữ nguyên RPC, phân quyền, dữ liệu khảo thí và thuật toán tìm mốc/lưới 2c.4h. Danh sách dài cuộn nội bộ, tiêu đề cố định.
- Kiểm thử thuật toán và Chromium với RPC giả lập; kiểm thử đọc/xuất Excel bằng thư viện CDN thực tế và Supabase thật chưa hoàn thành.

### v0.1.394-omr.2c.4i.1 – sửa nhập đáp án Excel
- Khi RPC tải thành công nhưng chưa có bản nháp, khởi tạo cấu hình trống có cấu trúc hợp lệ, không sinh mã đề mẫu. Không đọc JSON rỗng.
- Hỗ trợ ô góc trống, tiêu đề Câu/STT/Mã đề, số câu dạng 1–40 với đề một phần; vùng chỉ có hàng mã đề và đáp án theo thứ tự chỉ nhập sau xác nhận, đủ số câu và một phần duy nhất.
- Giữ mã đề dạng chuỗi, kiểm tra trùng/thiếu, xác nhận ghi đè và hiển thị danh sách mã đề sau nhập.
- Không đổi SQL, thuật toán nhận dạng, mẫu phiếu hoặc dữ liệu khảo thí. Kiểm thử parser, worksheet giả lập và Chromium RPC giả lập; chưa kiểm thử thư viện Excel thật hoặc Supabase thật.


### OMR 0.1.394-omr.2c.4i.3 – Mẫu đáp án Excel đơn giản
- Mẫu duy nhất sheet Đáp án, dòng 1 tên môn, dòng 2 Câu/Mã đề và các mã đề, từ dòng 3 câu hỏi. Một phần dùng 1…n, nhiều phần dùng I1, II1, III1. Biểu điểm cấu hình riêng.
- Mã đề Text 3/4 chữ số, không tự thêm số 0; dùng mã đã tạo hoặc để trống các cột mới. Xem trước bảng cuộn nội bộ, xác nhận trước khi thay bản nháp. Không tự lưu hoặc đồng bộ.

### OMR 2c.4i.3 – sửa nhập tệp Excel
- Tách tên hàm normalizeExcelLabel khỏi tham số label (tên nhóm chấm).
- Nghiệm thu sự kiện chọn tệp Excel và chọn sheet Đáp án, không chỉ kiểm thử parser hoặc clipboard.
- Giữ nguyên cấu trúc một sheet, biểu điểm và xác nhận nhập. Không migration SQL.


### OMR 2c.4i.4 – Lưu bộ đáp án
Nút Lưu bộ đáp án tại đầu và cuối khu vực; trạng thái lưu rõ ràng. Nhập Excel không tự ghi CSDL. Cho phép lưu đáp án đầy đủ dưới dạng bản nháp khi tổng biểu điểm chưa khớp, cần xác nhận; không kích hoạt chấm. RPC G2A giữ nguyên; đối chiếu tài liệu trả về trước khi báo đã lưu.

### OMR 2c.4i.5 – Bảng đáp án và biên bản đối soát
- Hiển thị toàn bộ mã đề theo cột, câu theo hàng; sửa trực tiếp, cuộn nội bộ hai chiều, cố định tiêu đề và cột câu.
- In biên bản đối soát từ nội dung hiện tại, ghi phạm vi, phiên bản và trạng thái lưu; chia nhóm tối đa 12 mã đề khi in A4 ngang, có chỗ ký. Không ghi dữ liệu hoặc điểm khi in.


## G3A – 2c.5a: nhận dạng hàng loạt thử nghiệm
- Hai menu Nhận dạng/Nhận dạng bổ sung dùng chung kết quả thử theo đợt và môn, lọc nhóm; cố định mẫu theo phiên bản trong mỗi nhóm.
- Chỉ quản trị, đọc ảnh cục bộ, không lưu qua tải lại/đăng xuất, không ghi điểm. Kiểm tra SHA-256 trùng ảnh và SBD trùng, đối chiếu nhóm, vắng, ô nghi vấn; không tự ghi đè.
- G3 chính thức cần lưu bền vững, phân quyền ảnh, kiểm dò và nhật ký; chưa kích hoạt chấm.


### G3A.1
- Mẫu phiếu là sức chứa, cấu trúc đề là số câu thực tế I/II/III lấy từ đáp án hoặc khai báo; cố định theo nhóm trong phiên.
- Xem ảnh gốc/lưới theo yêu cầu; phân trang 100 kết quả, không giới hạn cứng số ảnh mỗi lượt.
- Quy mô 100.000 bài/môn yêu cầu lưu trữ bền vững, hàng đợi worker, phân trang máy chủ; bản thử cục bộ chưa đạt nghiệm thu quy mô. Không ghi điểm.


### G3A.2 — v0.1.394-omr.2c.5a.2
Nhận dạng thử: đo độ tương phản nền cục bộ, so sánh các phương án cùng nhóm, giữ nguyên định vị và cấu trúc đề thực tế. Dấu ✓ xanh chỉ là ô đọc được, không phải đúng đáp án. Khung xám nét đứt cho nhóm trắng, khung cam cho nhóm nghi vấn (tô trùng, mờ, hình học). Không đánh dấu phần ngoài cấu trúc đề. Không tự sửa SBD theo tên file hoặc danh sách. Chưa ghi CSDL hoặc chấm chính thức; cần đối chứng ảnh thật trước nghiệm thu.


### v0.1.394-omr.2c.5a.3 – Kiểm dò thử nghiệm
- Chọn thư mục gốc và tự duyệt thư mục con; bỏ tệp không phải ảnh.
- Nhận dạng tô mờ có điều kiện tương phản và phân cách rõ; giữ cảnh báo tô trùng. Dấu V xanh lớn viền trắng.
- Kiểm dò riêng theo nhóm, sửa từng ô, lưu kết quả gốc và lịch sử trong phiên; chưa lưu CSDL, chưa mở quyền cán bộ hoặc chấm chính thức.


### 2c.5a.4 — phiên cục bộ, kiểm dò và chấm thử
- Lưu IndexedDB theo tài khoản/đợt/môn, từng ảnh và kết quả, cấu hình mẫu, lịch sử sửa và lần chấm; không ghi điểm khảo thí. Máy/trình duyệt hiện tại, không phải ranh giới bảo mật; chỉ quản trị viên trên máy tin cậy, một tab. Chọn lại thư mục để tiếp tục, bỏ qua ảnh đã lưu theo SHA-256.
- Kiểm dò theo Desktop 0.1.19: nhấn ô trên ảnh, lọc ô nghi vấn/bỏ trống, bài trước/sau, lưu lịch sử và dữ liệu gốc. Dấu V thu nhỏ, giữ viền trắng.
- Chấm thử theo đáp án đã lưu, kiểm tra thang điểm, số câu, SBD và mã đề; I/III sai, trống, nghi vấn = 0; II tính số ý đúng, điểm số chính xác đến 6 chữ số thập phân. Lần chấm lưu snapshot, cần chấm lại khi nguồn thay đổi. Chưa duyệt/đồng bộ, chưa kiểm thử quy mô 100.000 ảnh, chưa hỗ trợ che mã hóa hoặc nhiều thiết bị.
- Tiến độ chấm lưu theo lô 100 bài, có dừng/tiếp tục đúng phiên khi nguồn và đáp án không đổi; lịch sử lần chấm, chi tiết từng bài. Kiểm dò mở riêng bài, lưu vị trí đã mở và lớp phủ nhận dạng ban đầu.

### 2c.5b — G3B/G4B: lưu phiên và lưu vết tập trung (bản thử nghiệm quản trị)
- Bản tích lũy từ 2c.5a.3, bao gồm phần kiểm dò trực tiếp trên ảnh và chấm thử của 2c.5a.4 chưa bàn giao. Nguồn sự thật của phiên mới: schema riêng `omr_work_private`, không dùng IndexedDB làm nơi lưu chính. Chỉ quản trị viên được gọi RPC; không cấp quyền trực tiếp cho người dùng. Không có cơ chế che mã hóa ở bản này.
- Lưu ảnh nguyên gốc và SHA-256 cho bài nhận dạng thành công, kết quả nhận dạng, lớp phủ, mẫu/cấu trúc đề đã cố định, lượt tiếp nhận/bổ sung, vị trí kiểm dò theo tài khoản, điều chỉnh trước/sau, phiên đáp án/biểu điểm và các lô điểm thử. Lưu theo từng bài hoặc lô 100 kết quả điểm. Máy chủ xác nhận mới thông báo đã lưu. Khi lỗi lưu, dừng xử lý; mở lại để kiểm tra trạng thái, chọn lại thư mục và bỏ qua ảnh đã nhận dạng thành công. Không suy đoán đáp án từ tên ảnh/danh sách HS.
- Nhật ký do máy chủ ghi `auth.uid()`, thời gian và revision; cập nhật kiểm dò kiểm tra revision; ảnh và kết quả gốc không ghi đè. Không xóa nhật ký trong giao diện. FK restrict bảo vệ đợt/môn/nhóm có dữ liệu; chức năng lưu trữ/thu hồi và chính sách thời hạn lưu chưa xây dựng. Không tự di chuyển phiên cũ trong RAM/IndexedDB.
- SQL chỉ bổ sung schema riêng và RPC, không cập nhật bảng điểm khảo thí. Chấm chỉ là thử nghiệm, chưa duyệt/chưa đồng bộ. Kiểm dò/điểm thử do client tính, không coi là kết quả đã xác thực máy chủ.
- Phân trang truy vấn metadata 50 bản ghi, ảnh tải theo yêu cầu. Bản thử nghiệm dùng bytea trong PostgreSQL, tối đa 20 MB/ảnh (giới hạn dung lượng HTTP thực tế phụ thuộc hạ tầng); chưa tối ưu quy mô 100.000 bài, chưa kiểm thử tải lớn. Một người quản trị thao tác trên một môn tại một thời điểm. Kiến trúc chính thức cần private object storage, hàng đợi/worker, phân trang server và kiểm soát đồng thời toàn phiên. SQL cần kiểm thử staging trước production.


## 2c.5b.1 – Gắn bộ đáp án theo bài và lượt nhận dạng
- Nhận dạng chính tự lấy phiên bản đáp án lưu gần nhất đúng môn/nhóm; chỉ lấy cấu trúc đề khi đọc ảnh. Nhận dạng bổ sung cho phép chọn phiên bản khác cùng nhóm, cùng số câu và độ dài mã đề.
- Lưu ID phiên bản cho từng bài và lượt; hiển thị bộ đáp án đang sử dụng. Mã đề không tồn tại hoặc chưa gắn đáp án thì chặn chấm, không suy đoán.
- Cho phép quản trị chọn lại phiên bản từng bài có mã đề hợp lệ, yêu cầu lý do, kiểm tra revision, lưu nhật ký trước/sau trên CSDL. Bài cũ chưa có ID cần chọn rõ ràng; không suy diễn từ phiên bản mới nhất.
- Chấm theo phiên bản từng bài, lưu snapshot đáp án theo lần chấm. Không đổi điểm khảo thí chính thức. Đề khác số câu cần nhóm riêng.


### 2c.5b.2 – Tối ưu nhận dạng
- Chồng lấp xử lý ảnh tiếp theo và lưu ảnh hiện tại, tối đa một ảnh chờ. Chỉ xác nhận sau RPC; lỗi lưu dừng, không ghi tiếp. Giữ nguyên ngưỡng nhận dạng, lịch sử và dữ liệu khảo thí.


### 2c.5b.3 – Hàng đợi nhận dạng độc lập, xóa kết quả có lưu vết
- Nút **Chọn thư mục bài thi** thay cho nhãn trình duyệt Chọn tệp; lấy ảnh trong thư mục con.
- Mặc định nhận dạng xong mới tự lưu CSDL; tùy chọn lưu song song hoặc lưu thủ công. Lưu tạm IndexedDB theo tài khoản/đợt/môn; không chờ RPC trong vòng lặp mặc định. Tối đa 4 bản ghi/lô, giới hạn kích thước lô; chỉ xác nhận sau ACK; giữ hàng đợi lỗi.
- Tiến độ nhận dạng riêng tiến độ lưu (số bản ghi, gồm thông tin lượt). Bản thử nghiệm một quản trị viên, dùng máy/trình duyệt tin cậy; không xóa dữ liệu trang khi chưa lưu.
- Xóa logic: bài chọn, bài cần kiểm dò, lượt, nhóm, toàn môn. Preview số lượng và phiên bản, xác nhận + lý do, audit trước/sau; giữ ảnh gốc, không ghi điểm khảo thí. Chỉ xóa khi đã lưu hết hàng đợi của môn (chưa hủy từng tác vụ pending).
- Mã thế hệ theo môn chặn ghi từ phiên cũ. Không tự đổi thế hệ của hàng đợi. Nhận dạng lại ảnh lần xóa gần nhất của nhóm, lưu kết quả mới và bảo toàn lịch sử; cho phép chọn lại mẫu nếu nhóm không còn bài. Lần chấm cũ không còn hiệu lực khi nguồn thay đổi.
- Chưa nghiệm thu SQL PostgreSQL, IndexedDB thực tế qua F5, giao diện tích hợp, hiệu năng 100.000 bài. Không dùng để chấm chính thức trước nghiệm thu.


### 2c.5b.4 – Tối ưu ghi CSDL OMR
- Lô tối đa 24 bản ghi, ngân sách 6 MiB ước lượng dữ liệu truyền; ảnh lớn hợp lệ được gửi riêng. Giữ nguyên ảnh gốc, epoch, ACK, kiểm tra quyền, audit và retry.
- Tái sử dụng SHA-256 phía SQL; chỉ mục bản ghi phía trình duyệt; không đếm hàng đợi sau từng lô. Không thay đổi thuật toán nhận dạng hoặc điểm chính thức.
- Vẫn lưu Base64 trong PostgreSQL; kho ảnh riêng tư là nhiệm vụ tiếp theo.


## 2c.5b.5 — Nguồn ảnh ngoài PostgreSQL (thử nghiệm)
- Google Drive của nhà trường là kho ảnh tập trung dài hạn; giai đoạn này chọn thư mục đồng bộ Google Drive for Desktop hoặc thư mục máy tính.
- Ảnh mới không ghi vào PostgreSQL; lưu imageRef (kind, rootId, rootName, path, size), SHA-256 và kết quả nghiệp vụ; truy cập thư mục qua File System Access API, lưu handle trong IndexedDB theo tài khoản/đợt/môn. Khi mất quyền hoặc đổi máy phải liên kết lại, đối chiếu SHA-256 trước khi xem.
- Bảo toàn ảnh CSDL cũ; nhận dạng lại có thể tham chiếu ảnh cũ thay vì nhân bản. Không xóa ảnh gốc. Hoàn tất hàng đợi 2c.5b.4 trước migration.
- Giai đoạn tiếp: Drive API + lưu drive_file_id đã kiểm chứng; kho bài thi chung trắc nghiệm/tự luận; công bố bài làm theo học sinh/kỳ/khối, truy xuất qua Edge Function kiểm quyền, không chia sẻ công khai, lưu vết truy cập. Chưa triển khai cổng xem bài hoặc xác nhận đồng bộ Drive ở bản này.


### 2c.5b.5.1 – Chuẩn hóa giao diện danh sách và kiểm dò
- Bỏ cột Bộ đáp án trong danh sách nhận dạng/kiểm dò; giữ liên kết, thông tin ở chi tiết và nút chọn đáp án trong nhận dạng; ở danh sách kiểm dò chỉ hiện nút khi chưa gắn hoặc mã đề không phù hợp.
- Checkbox OMR 16 × 16 CSS px, nhãn kiểm dò nằm ngang, giữ focus bàn phím. Không thay đổi dấu tích trên ảnh hoặc SQL.

### 2c.5b.5.2 – Giao diện kiểm dò thu gọn
- Mặc định chỉ hiển thị ô cần kiểm dò phần I/II, SBD, mã đề; có thể bỏ lọc để sửa mọi ô. Phần III một dòng/câu, hiển thị giá trị tổng hợp và các ô chữ số nhỏ; cập nhật tức thì khi chọn trên ảnh hoặc ô. Ký hiệu hiển thị - (trống), * (tô trùng), ? (nghi vấn khác); giữ giá trị nội bộ cũ và quy tắc lưu điểm.
- Ưu tiên diện tích ảnh, nút toàn màn hình (Esc để thoát), giữ điều hướng và lưu kiểm dò. Không thay đổi SQL, nhận dạng, quyền, dữ liệu hoặc thuật toán chấm. Chưa xử lý sai lệch danh sách Địa lý.

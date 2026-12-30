/**
 * Nguồn dữ liệu tĩnh duy nhất của ứng dụng:
 * - 13 môn, 4 nhóm
 * - 5 chiều đánh giá với trọng số cố định
 * - 65 câu hỏi (13 môn × 5 câu)
 * - Hồ sơ điều chỉnh nhanh + lớp "Cảnh báo thực tế"
 */

export type SubjectId =
  | 'math'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'literature'
  | 'english'
  | 'chinese'
  | 'french'
  | 'japanese'
  | 'geography'
  | 'history'
  | 'informatics'
  | 'civics';

export type GroupId = 'natural' | 'social' | 'language' | 'tech';

export type DimensionKey = 'interest' | 'thinking' | 'pressure' | 'style' | 'confidence';

export interface DimensionDefinition {
  key: DimensionKey;
  label: string;
  shortLabel: string;
  weight: number;
  description: string;
}

export const DIMENSIONS: readonly DimensionDefinition[] = [
  {
    key: 'interest',
    label: 'Hứng thú tự nhiên',
    shortLabel: 'Hứng thú',
    weight: 0.25,
    description: 'Mức tò mò, thích thú tự nhiên với môn học.',
  },
  {
    key: 'thinking',
    label: 'Tư duy đặc thù',
    shortLabel: 'Tư duy',
    weight: 0.25,
    description: 'Mức hợp với kiểu suy nghĩ cốt lõi của môn.',
  },
  {
    key: 'pressure',
    label: 'Chịu áp lực / cày đề',
    shortLabel: 'Áp lực',
    weight: 0.2,
    description: 'Mức chịu được cường độ ôn luyện và thi đấu.',
  },
  {
    key: 'style',
    label: 'Hợp cách học',
    shortLabel: 'Cách học',
    weight: 0.15,
    description: 'Mức hợp với cách học đặc trưng: ghi nhớ, suy luận hay thực hành.',
  },
  {
    key: 'confidence',
    label: 'Tự tin thực tế',
    shortLabel: 'Tự tin',
    weight: 0.15,
    description: 'Mức tin vào nền hiện có để xử lý một đề HSG mới.',
  },
] as const;

export const DIMENSION_BY_KEY: Record<DimensionKey, DimensionDefinition> = Object.fromEntries(
  DIMENSIONS.map((dimension) => [dimension.key, dimension]),
) as Record<DimensionKey, DimensionDefinition>;

export const LIKERT_OPTIONS = [
  { value: 1, label: 'Không đúng chút nào', shortLabel: 'Không đúng' },
  { value: 2, label: 'Đúng một chút', shortLabel: 'Hơi đúng' },
  { value: 3, label: 'Đúng khoảng một nửa', shortLabel: 'Phân vân' },
  { value: 4, label: 'Khá đúng', shortLabel: 'Khá đúng' },
  { value: 5, label: 'Rất đúng với mình', shortLabel: 'Rất đúng' },
] as const;

export interface GroupDefinition {
  id: GroupId;
  label: string;
  description: string;
}

/** Thứ tự nhóm dùng cho bộ lọc biểu đồ. */
export const GROUPS: readonly GroupDefinition[] = [
  { id: 'natural', label: 'Tự nhiên', description: 'Toán, Lý, Hóa, Sinh' },
  { id: 'social', label: 'Xã hội', description: 'Văn, Địa, Sử, GDCD' },
  { id: 'language', label: 'Ngoại ngữ', description: 'Anh, Trung, Pháp, Nhật' },
  { id: 'tech', label: 'Công nghệ', description: 'Tin học' },
] as const;

export const GROUP_BY_ID: Record<GroupId, GroupDefinition> = Object.fromEntries(
  GROUPS.map((group) => [group.id, group]),
) as Record<GroupId, GroupDefinition>;

/**
 * Hồ sơ tĩnh 0–100 dùng cho các nút "Điều chỉnh nhanh".
 * Không phụ thuộc câu trả lời; công thức điều chỉnh nằm trong engine/recommend.ts.
 */
export interface SubjectTraits {
  /** Mức độ bứt phá/tiến bộ thấy rõ sớm khi luyện đều. */
  speed: number;
  /** Mức thiên về suy luận, cơ chế, chứng minh. */
  reasoning: number;
  /** Mức thiên về ngôn ngữ, ghi nhớ có hệ thống. */
  languageMemory: number;
  /** Mức áp lực tính toán định lượng trong đề HSG. */
  mathLoad: number;
}

export interface SubjectDefinition {
  id: SubjectId;
  order: number;
  name: string;
  fullName: string;
  mark: string;
  group: GroupId;
  /** Cụm mô tả kiểu tư duy, dùng để ghép câu giải thích. */
  thinkingPhrase: string;
  /** Cụm mô tả kiểu học, dùng để ghép câu giải thích. */
  stylePhrase: string;
  commonMisconception: string;
  examReality: string;
  traits: SubjectTraits;
  questions: Record<DimensionKey, string>;
}

export const SUBJECTS: readonly SubjectDefinition[] = [
  {
    id: 'math',
    order: 0,
    name: 'Toán',
    fullName: 'Toán học',
    mark: 'To',
    group: 'natural',
    thinkingPhrase: 'logic – chứng minh',
    stylePhrase: 'tự chứng minh lại và giải bài nâng cao',
    commonMisconception:
      'Giỏi tính nhanh, làm tốt bài cơ bản là hợp với Toán HSG.',
    examReality:
      'Đề HSG nặng về chứng minh, bất đẳng thức, tổ hợp – số học và tư duy linh hoạt, không chỉ áp công thức.',
    traits: { speed: 30, reasoning: 98, languageMemory: 22, mathLoad: 98 },
    questions: {
      interest: 'Mình thích ngồi lại với một bài toán khó chỉ để tìm ra cách giải đẹp.',
      thinking: 'Mình thấy các bài chứng minh, bất đẳng thức hay tổ hợp hấp dẫn hơn việc tính theo công thức có sẵn.',
      pressure: 'Mình chịu được việc mỗi ngày làm nhiều bài nâng cao và sửa lỗi sai tỉ mỉ.',
      style: 'Mình học Toán hiệu quả nhất khi tự suy luận, chứng minh lại thay vì học thuộc lời giải.',
      confidence: 'Với một đề Toán HSG lạ, mình tin mình đủ nền để thử hướng tiếp cận thay vì bỏ cuộc.',
    },
  },
  {
    id: 'physics',
    order: 1,
    name: 'Vật lý',
    fullName: 'Vật lý',
    mark: 'Lý',
    group: 'natural',
    thinkingPhrase: 'mô hình hóa và biện luận hiện tượng',
    stylePhrase: 'đi từ bản chất hiện tượng đến công thức',
    commonMisconception:
      'Thích công nghệ, máy móc hay làm thí nghiệm là hợp với Vật lý HSG.',
    examReality:
      'Đề HSG nghiêng về mô hình hóa hiện tượng, biện luận và giải bài định lượng nhiều bước, không phải mẹo thực hành.',
    traits: { speed: 38, reasoning: 92, languageMemory: 32, mathLoad: 92 },
    questions: {
      interest: 'Mình tò mò muốn biết vì sao một hiện tượng chuyển động hay điện – từ lại xảy ra như vậy.',
      thinking: 'Mình thích dựng mô hình, vẽ hình và biện luận từng bước để giải một bài Vật lý.',
      pressure: 'Mình sẵn sàng làm đi làm lại các bài Vật lý nhiều bước để nhớ dạng và tránh lỗi.',
      style: 'Mình hiểu Vật lý tốt hơn khi xuất phát từ bản chất hiện tượng rồi mới dùng công thức.',
      confidence: 'Mình tự tin xử lý một bài Vật lý lạ bằng cách phân tích hiện tượng và đặt đúng đại lượng.',
    },
  },
  {
    id: 'chemistry',
    order: 2,
    name: 'Hóa học',
    fullName: 'Hóa học',
    mark: 'Hóa',
    group: 'natural',
    thinkingPhrase: 'lý giải bản chất phản ứng',
    stylePhrase: 'hiểu cơ chế rồi luyện tính toán',
    commonMisconception:
      'Học thuộc phương trình, nhớ màu dung dịch là đủ để học Hóa HSG.',
    examReality:
      'Đề HSG đòi hỏi bản chất phản ứng, cân bằng, tính toán định lượng và suy luận cấu trúc, không thể chỉ học thuộc lòng.',
    traits: { speed: 50, reasoning: 78, languageMemory: 52, mathLoad: 70 },
    questions: {
      interest: 'Mình thích tìm hiểu vì sao các chất phản ứng với nhau và điều gì tạo ra hiện tượng đó.',
      thinking: 'Mình thích suy luận bản chất phản ứng, cân bằng và tính lượng chất hơn là học thuộc phương trình.',
      pressure: 'Mình chịu được việc học nhiều dạng bài Hóa và luyện tính toán tỉ mỉ để không sai số.',
      style: 'Mình học Hóa tốt nhất khi hiểu cơ chế phản ứng rồi mới luyện bài tập vận dụng.',
      confidence: 'Mình tự tin giải một bài Hóa mới nếu đề cho hiện tượng và dữ kiện định lượng.',
    },
  },
  {
    id: 'biology',
    order: 3,
    name: 'Sinh học',
    fullName: 'Sinh học',
    mark: 'Sinh',
    group: 'natural',
    thinkingPhrase: 'suy luận cơ chế và dữ liệu',
    stylePhrase: 'ghi nhớ có cấu trúc kèm giải thích cơ chế',
    commonMisconception:
      'Chỉ cần học thuộc lòng nhiều là có thể giỏi Sinh học HSG.',
    examReality:
      'Đề HSG yêu cầu suy luận di truyền, sinh lý – sinh thái và xử lý dữ liệu thí nghiệm, không chỉ kể lại kiến thức.',
    traits: { speed: 56, reasoning: 68, languageMemory: 72, mathLoad: 32 },
    questions: {
      interest: 'Mình thích tìm hiểu cơ chế hoạt động của cơ thể sống, di truyền và hệ sinh thái.',
      thinking: 'Mình thích suy luận theo sơ đồ, xử lý dữ liệu và giải thích quan hệ nhân – quả trong Sinh học.',
      pressure: 'Mình chịu được khối lượng kiến thức Sinh rộng và việc ôn đi ôn lại nhiều lần.',
      style: 'Mình học Sinh hiệu quả khi vừa ghi nhớ có cấu trúc, vừa tự giải thích cơ chế.',
      confidence: 'Mình tự tin xử lý một câu Sinh học mới bằng cách nối dữ kiện với cơ chế đã học.',
    },
  },
  {
    id: 'literature',
    order: 4,
    name: 'Ngữ văn',
    fullName: 'Ngữ văn',
    mark: 'Văn',
    group: 'social',
    thinkingPhrase: 'cảm thụ và lập luận văn học',
    stylePhrase: 'đọc sâu rồi tự viết bằng giọng mình',
    commonMisconception:
      'Cứ viết hay, nhiều cảm xúc là hợp với Ngữ văn HSG.',
    examReality:
      'Đề HSG kiểm tra lập luận văn học, cảm thụ tinh tế và khả năng triển khai luận điểm mạch lạc trong thời gian ngắn.',
    traits: { speed: 44, reasoning: 58, languageMemory: 88, mathLoad: 8 },
    questions: {
      interest: 'Mình thích đọc và suy ngẫm về con người, đời sống qua các tác phẩm văn học.',
      thinking: 'Mình thích tự tìm luận điểm, chọn dẫn chứng và lập luận cho một đề cảm thụ văn học.',
      pressure: 'Mình chịu được việc viết nhiều bài văn và sửa đi sửa lại từng đoạn để diễn đạt sắc hơn.',
      style: 'Mình học Văn hiệu quả khi đọc sâu, ghi chép ý tưởng và tự viết lại bằng giọng của mình.',
      confidence: 'Mình tự tin có thể triển khai một đề Văn mở trong thời gian làm bài.',
    },
  },
  {
    id: 'english',
    order: 5,
    name: 'Tiếng Anh',
    fullName: 'Tiếng Anh',
    mark: 'Anh',
    group: 'language',
    thinkingPhrase: 'phân tích ngôn ngữ và viết luận',
    stylePhrase: 'đọc nhiều, ghi chú cách dùng và tự viết',
    commonMisconception:
      'Giao tiếp tốt, nói trôi chảy là đủ để hợp với Tiếng Anh HSG.',
    examReality:
      'Đề HSG nghiêng về đọc hiểu học thuật, viết luận lập luận và phân tích ngôn ngữ chính xác, không chỉ phản xạ giao tiếp.',
    traits: { speed: 66, reasoning: 42, languageMemory: 92, mathLoad: 6 },
    questions: {
      interest: 'Mình thích đọc, nghe và khám phá cách diễn đạt của tiếng Anh mỗi ngày.',
      thinking: 'Mình thích phân tích cấu trúc câu, sắc thái từ và lập luận bằng tiếng Anh hơn là chỉ học mẫu câu.',
      pressure: 'Mình chịu được việc luyện đều từ vựng, ngữ pháp và làm nhiều đề đọc – viết tiếng Anh.',
      style: 'Mình học tiếng Anh hiệu quả khi đọc nhiều, ghi chú cách dùng thật và tự viết lại.',
      confidence: 'Mình tự tin xử lý một bài đọc hiểu học thuật hoặc bài viết luận tiếng Anh.',
    },
  },
  {
    id: 'chinese',
    order: 6,
    name: 'Tiếng Trung',
    fullName: 'Tiếng Trung',
    mark: 'Trung',
    group: 'language',
    thinkingPhrase: 'xử lý chữ Hán trong ngữ cảnh',
    stylePhrase: 'nhớ chữ theo bộ thủ và lặp lại ngắt quãng',
    commonMisconception:
      'Thích phim, âm nhạc hay văn hóa Trung Quốc là hợp với Tiếng Trung HSG.',
    examReality:
      'Đề HSG kiểm tra từ vựng – ngữ pháp chính xác, đọc hiểu dài và dịch viết, đòi hỏi tích lũy chữ Hán bền bỉ.',
    traits: { speed: 72, reasoning: 34, languageMemory: 96, mathLoad: 4 },
    questions: {
      interest: 'Mình thích học chữ Hán và tìm hiểu cách người Trung Quốc diễn đạt suy nghĩ.',
      thinking: 'Mình thích suy luận nghĩa từ trong ngữ cảnh và nhận ra quy luật ngữ pháp của tiếng Trung.',
      pressure: 'Mình chịu được việc mỗi ngày tích lũy chữ Hán, từ vựng và luyện viết đều đặn.',
      style: 'Mình học tiếng Trung hiệu quả khi ghi nhớ chữ theo bộ thủ, cụm từ và lặp lại ngắt quãng.',
      confidence: 'Mình tự tin đọc một đoạn tiếng Trung mới và diễn đạt lại ý chính bằng chữ Hán.',
    },
  },
  {
    id: 'french',
    order: 7,
    name: 'Tiếng Pháp',
    fullName: 'Tiếng Pháp',
    mark: 'Pháp',
    group: 'language',
    thinkingPhrase: 'tìm quy luật ngữ pháp và diễn đạt',
    stylePhrase: 'luyện nghe – đọc và nhớ mẫu câu theo ngữ cảnh',
    commonMisconception:
      'Thích thời trang, âm nhạc hay văn hóa Pháp là hợp với Tiếng Pháp HSG.',
    examReality:
      'Đề HSG đòi hỏi ngữ pháp chặt, đọc hiểu văn bản và diễn đạt viết chính xác; cần kỷ luật học đều chứ không chỉ yêu văn hóa.',
    traits: { speed: 60, reasoning: 44, languageMemory: 92, mathLoad: 8 },
    questions: {
      interest: 'Mình thích âm thanh, cách diễn đạt và văn hóa Pháp, muốn học tiếng Pháp lâu dài.',
      thinking: 'Mình thích tìm quy luật ngữ pháp và so sánh cách diễn đạt tiếng Pháp với tiếng Việt.',
      pressure: 'Mình chịu được việc học thuộc họ động từ, giống danh từ và luyện viết đều mỗi ngày.',
      style: 'Mình học tiếng Pháp hiệu quả khi luyện nghe – đọc nhiều và ghi nhớ mẫu câu theo ngữ cảnh.',
      confidence: 'Mình tự tin đọc hiểu một văn bản tiếng Pháp và viết một đoạn lập luận ngắn.',
    },
  },
  {
    id: 'japanese',
    order: 8,
    name: 'Tiếng Nhật',
    fullName: 'Tiếng Nhật',
    mark: 'Nhật',
    group: 'language',
    thinkingPhrase: 'nhận diện quy luật và sắc thái ngôn ngữ',
    stylePhrase: 'học theo cụm, đặt câu và ôn bằng thẻ ghi nhớ',
    commonMisconception:
      'Mê anime, manga là học Tiếng Nhật HSG sẽ nhanh và dễ hợp.',
    examReality:
      'Đề HSG kiểm tra Kanji, ngữ pháp, đọc hiểu và viết theo chuẩn học thuật; đam mê văn hóa chỉ là bước đệm, không thay được kỷ luật.',
    traits: { speed: 70, reasoning: 34, languageMemory: 96, mathLoad: 4 },
    questions: {
      interest: 'Mình thích tiếng Nhật và muốn hiểu văn hóa, cách giao tiếp của người Nhật.',
      thinking: 'Mình thích nhận ra quy luật ngữ pháp, trật tự câu và sắc thái lịch sự trong tiếng Nhật.',
      pressure: 'Mình chịu được việc học Kanji, từ vựng mỗi ngày và luyện đề đọc hiểu dài.',
      style: 'Mình học tiếng Nhật hiệu quả khi học theo cụm, đặt câu và ôn tập đều bằng thẻ ghi nhớ.',
      confidence: 'Mình tự tin đọc một đoạn tiếng Nhật mới và diễn đạt ý mình bằng câu đơn giản.',
    },
  },
  {
    id: 'geography',
    order: 9,
    name: 'Địa lý',
    fullName: 'Địa lý',
    mark: 'Địa',
    group: 'social',
    thinkingPhrase: 'giải thích quan hệ tự nhiên – kinh tế – xã hội',
    stylePhrase: 'gắn số liệu với bản đồ và câu hỏi vì sao',
    commonMisconception:
      'Chỉ cần nhớ số liệu và đọc bản đồ là giỏi Địa lý HSG.',
    examReality:
      'Đề HSG yêu cầu giải thích quan hệ tự nhiên – kinh tế – xã hội và phân tích Atlas, biểu đồ, không chỉ tái hiện số liệu.',
    traits: { speed: 62, reasoning: 60, languageMemory: 78, mathLoad: 28 },
    questions: {
      interest: 'Mình thích tìm hiểu vì sao vùng đất này khác vùng kia về tự nhiên, dân cư và kinh tế.',
      thinking: 'Mình thích đọc Atlas, biểu đồ và giải thích quan hệ giữa tự nhiên với phát triển kinh tế – xã hội.',
      pressure: 'Mình chịu được việc ghi nhớ nhiều vùng, số liệu và luyện đề Địa lý đều đặn.',
      style: 'Mình học Địa hiệu quả khi gắn số liệu với bản đồ và tự đặt câu hỏi vì sao.',
      confidence: 'Mình tự tin xử lý một đề Địa mới bằng cách khai thác Atlas và suy luận từ dữ kiện.',
    },
  },
  {
    id: 'history',
    order: 10,
    name: 'Lịch sử',
    fullName: 'Lịch sử',
    mark: 'Sử',
    group: 'social',
    thinkingPhrase: 'so sánh, đánh giá và lập luận lịch sử',
    stylePhrase: 'dựng trục thời gian và tự kể lại theo ý mình',
    commonMisconception:
      'Học thuộc năm tháng, sự kiện là đủ điểm cao môn Lịch sử HSG.',
    examReality:
      'Đề HSG kiểm tra lập luận lịch sử, so sánh, đánh giá nguyên nhân – hệ quả và liên hệ bối cảnh, không phải kể lại sự kiện.',
    traits: { speed: 50, reasoning: 62, languageMemory: 88, mathLoad: 5 },
    questions: {
      interest: 'Mình thích tìm hiểu vì sao lịch sử diễn ra như vậy và những lựa chọn của con người trong quá khứ.',
      thinking: 'Mình thích so sánh, đánh giá nguyên nhân – hệ quả và tự lập luận về một vấn đề lịch sử.',
      pressure: 'Mình chịu được việc ghi nhớ nhiều mốc lịch sử và luyện viết luận đều đặn.',
      style: 'Mình học Sử hiệu quả khi dựng trục thời gian, tìm mối liên hệ và tự kể lại bằng lời của mình.',
      confidence: 'Mình tự tin xây dựng lập luận cho một đề Lịch sử mới thay vì chỉ kể lại sự kiện.',
    },
  },
  {
    id: 'informatics',
    order: 11,
    name: 'Tin học',
    fullName: 'Tin học',
    mark: 'Tin',
    group: 'tech',
    thinkingPhrase: 'thuật toán, chứng minh và độ phức tạp',
    stylePhrase: 'tự cài đặt, thử nghiệm và tối ưu lời giải',
    commonMisconception:
      'Thích phần cứng, công nghệ hay dùng máy tính giỏi là hợp với Tin học HSG.',
    examReality:
      'Đề HSG thiên về thuật toán, cấu trúc dữ liệu, độ phức tạp và toán rời rạc; lập trình chỉ là công cụ để hiện thực ý tưởng.',
    traits: { speed: 46, reasoning: 96, languageMemory: 28, mathLoad: 86 },
    questions: {
      interest: 'Mình thích tự nghĩ cách giải một bài toán bằng thuật toán, không chỉ dùng phần mềm có sẵn.',
      thinking: 'Mình thích phân tích bài toán, chứng minh tính đúng và ước lượng độ phức tạp của thuật toán.',
      pressure: 'Mình chịu được việc code đi code lại, sửa lỗi và làm nhiều bài thuật toán khó trong thời gian dài.',
      style: 'Mình học Tin hiệu quả khi tự cài đặt, thử nghiệm và tối ưu lời giải thay vì chỉ đọc code mẫu.',
      confidence: 'Mình tự tin biến một ý tưởng thuật toán thành chương trình chạy đúng trong giới hạn đề.',
    },
  },
  {
    id: 'civics',
    order: 12,
    name: 'GDCD',
    fullName: 'Giáo dục công dân',
    mark: 'CD',
    group: 'social',
    thinkingPhrase: 'vận dụng kiến thức công dân, pháp luật – kinh tế vào tình huống',
    stylePhrase: 'gắn kiến thức công dân, pháp luật với tình huống thật và tranh luận đa góc nhìn',
    commonMisconception:
      'Chỉ cần học thuộc bài đạo đức và điều luật là giỏi GDCD HSG.',
    examReality:
      'Đề HSG GDCD yêu cầu vận dụng kiến thức công dân, pháp luật – kinh tế vào tình huống thực, phân tích lập luận và đề xuất phương án, không chỉ chép quy định.',
    traits: { speed: 64, reasoning: 54, languageMemory: 82, mathLoad: 12 },
    questions: {
      interest: 'Mình thích tìm hiểu các vấn đề công dân, pháp luật và kinh tế trong đời sống hằng ngày.',
      thinking: 'Mình thích phân tích một tình huống thực tế, tìm quy định pháp luật phù hợp và lập luận phương án xử lý.',
      pressure: 'Mình chịu được việc ghi nhớ nhiều khái niệm, quy định và luyện đề tình huống đều đặn.',
      style: 'Mình học GDCD hiệu quả khi gắn quy định với tình huống thật và tự tranh luận nhiều góc nhìn.',
      confidence: 'Mình tự tin xử lý một tình huống mới bằng cách chỉ ra vấn đề pháp lý – kinh tế và đề xuất cách giải quyết.',
    },
  },
] as const;

export interface Question {
  id: string;
  subjectId: SubjectId;
  dimension: DimensionKey;
  weight: number;
  text: string;
  /** Thứ tự gốc 0–64, dùng làm tie-breaker cuối cùng. */
  order: number;
}

export const SUBJECT_BY_ID: Record<SubjectId, SubjectDefinition> = Object.fromEntries(
  SUBJECTS.map((subject) => [subject.id, subject]),
) as Record<SubjectId, SubjectDefinition>;

export function questionId(subjectId: SubjectId, dimension: DimensionKey): string {
  return `${subjectId}-${dimension}`;
}

/** 65 câu hỏi, sinh trực tiếp từ dữ liệu môn để không lệch nội dung. */
export const QUESTIONS: readonly Question[] = SUBJECTS.flatMap((subject) =>
  DIMENSIONS.map((dimension) => ({
    id: questionId(subject.id, dimension.key),
    subjectId: subject.id,
    dimension: dimension.key,
    weight: dimension.weight,
    text: subject.questions[dimension.key],
    order: subject.order * DIMENSIONS.length + DIMENSIONS.findIndex((d) => d.key === dimension.key),
  })),
);

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(
  QUESTIONS.map((question) => [question.id, question]),
) as Record<string, Question>;

export const TOTAL_SUBJECTS = SUBJECTS.length;
export const TOTAL_QUESTIONS = QUESTIONS.length;

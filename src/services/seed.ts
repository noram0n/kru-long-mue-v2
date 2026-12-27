import type { Activity, ActivityFile, AppNotification, CoinTransaction, DB, QAPost, Review, User, UserLibraryItem, PayoutRequest, Bookmark, Follow } from '../types';
import { computeFreeCoinPrice } from '../lib/coins';
import { getWeekId } from '../lib/week';
import { generateWeeklyMissions } from '../lib/missions';

export const DEMO_USER_IDS = { teacher: 'u_teacher', creator: 'u_creator', admin: 'u_admin' } as const;

export function buildSeed(now = new Date()): DB {
  const ago = (min: number) => new Date(now.getTime() - min * 60000).toISOString();
  const day = 24 * 60;
  const week = getWeekId(now);

  const users: User[] = [
    { id: 'u_teacher', email: 'mali@school.ac.th', name: 'ครูมะลิ ใจดี', school_name: 'โรงเรียนบ้านหนองบัว', role: 'teacher', target_grades: [1, 2, 3], target_subjects: ['math', 'science', 'thai'], free_coins_balance: 15, paid_coins_balance: 20, created_at: ago(40 * day), avatar_color: '#f59e0b', purposes: ['find_activity', 'find_worksheet'], onboarded: true, bio: 'สอนห้องรวม ป.1–3 ชอบทำสื่อจากของรอบตัว' },
    { id: 'u_creator', email: 'somchai@school.ac.th', name: 'ครูสมชาย นักประดิษฐ์', school_name: 'โรงเรียนบ้านดอนแก้ว', role: 'creator', target_grades: [3, 4, 5, 6], target_subjects: ['science', 'math', 'social'], free_coins_balance: 42, paid_coins_balance: 30, created_at: ago(200 * day), avatar_color: '#22c55e', purposes: ['share_earn'], onboarded: true, bio: 'ครูวิทย์โรงเรียนขนาดเล็ก ชอบเปลี่ยนขยะเป็นสื่อการสอน' },
    { id: 'u_admin', email: 'admin@krulongmue.th', name: 'แอดมินฝ้าย', school_name: 'ทีมงานครูลงมือ', role: 'admin', target_grades: [], target_subjects: [], free_coins_balance: 0, paid_coins_balance: 0, created_at: ago(365 * day), avatar_color: '#1e3156', onboarded: true },
    { id: 'u_nok', email: 'nok@school.ac.th', name: 'ครูนกน้อย ภาษางาม', school_name: 'โรงเรียนวัดป่าสัก', role: 'creator', target_grades: [1, 2, 3], target_subjects: ['thai', 'english', 'art'], free_coins_balance: 10, paid_coins_balance: 5, created_at: ago(150 * day), avatar_color: '#ec4899', onboarded: true, bio: 'นิทานและหุ่นมือคือเพื่อนของเด็ก ๆ' },
    { id: 'u_dang', email: 'dang@school.ac.th', name: 'ครูแดง สายคำนวณ', school_name: 'โรงเรียนบ้านห้วยทราย', role: 'creator', target_grades: [2, 3, 4, 5], target_subjects: ['math'], free_coins_balance: 8, paid_coins_balance: 12, created_at: ago(120 * day), avatar_color: '#6366f1', onboarded: true, bio: 'คณิตสนุกได้ ถ้าได้จับต้อง' },
    { id: 'u_pim', email: 'pim@school.ac.th', name: 'ครูพิมพ์ใจ รักถิ่น', school_name: 'โรงเรียนบ้านโคกสูง', role: 'teacher', target_grades: [4, 5, 6], target_subjects: ['social', 'art'], free_coins_balance: 20, paid_coins_balance: 0, created_at: ago(90 * day), avatar_color: '#0ea5e9', onboarded: true },
  ];

  type Seed = Omit<Activity, 'price_free_coins' | 'allow_free_coins' | 'status' | 'created_at'> & { allow?: boolean; age: number };
  const raw: Seed[] = [
    { id: 'a_seed_math', creator_id: 'u_dang', title: 'ใบงานบวกลบเลขด้วยเมล็ดถั่ว', description: 'ใบงานคณิต ป.1–2 ให้เด็กใช้เมล็ดถั่วเขียวแทนจำนวน นับ-รวม-แยก แล้วบันทึกลงใบงาน เข้าใจการบวกลบจากของจริง', category_type: 'worksheet', price_paid_coins: 0, is_multigrade: true, grade_levels: [1, 2], subjects: ['math'], local_materials: ['leaf_seed'], cover_hue: 95, cover_emoji: '🫘', duration_minutes: 30, age: 3 * day, view_count: 412 },
    { id: 'a_water_filter', creator_id: 'u_creator', title: 'เครื่องกรองน้ำจากขวดพลาสติก', description: 'ทดลองกรองน้ำขุ่นด้วยชั้นทราย กรวด ถ่าน ในขวดพลาสติกเหลือใช้ สังเกตความใสก่อน-หลัง ฝึกตั้งสมมติฐานและบันทึกผล', category_type: 'handson', price_paid_coins: 15, allow: true, is_multigrade: true, grade_levels: [4, 5, 6], subjects: ['science'], local_materials: ['plastic_bottle', 'leaf_seed'], cover_hue: 200, cover_emoji: '💧', duration_minutes: 50, age: 1 * day, view_count: 980 },
    { id: 'a_story_anim', creator_id: 'u_nok', title: 'นิทานภาพเคลื่อนไหว "หนูน้อยรักษ์โลก"', description: 'สื่อนิทาน PPT พร้อมเสียงบรรยาย ชวนเด็กคิดเรื่องการแยกขยะ มีคำถามชวนคิดท้ายเรื่องและใบกิจกรรมระบายสี', category_type: 'media', price_paid_coins: 35, allow: true, is_multigrade: false, grade_levels: [1, 2, 3], subjects: ['thai'], local_materials: [], cover_hue: 140, cover_emoji: '🐭', duration_minutes: 40, age: 6 * day, view_count: 1530 },
    { id: 'a_fraction_pizza', creator_id: 'u_creator', title: 'ชุดสื่อเศษส่วนพิซซ่าจากกระดาษลัง', description: 'สไลด์ประกอบการสอน 24 หน้า + แม่แบบพิซซ่ากระดาษลังแบ่ง 2/3/4/6/8 ส่วน ใช้สอนเศษส่วนเท่ากันและการเปรียบเทียบ', category_type: 'media', price_paid_coins: 50, allow: false, is_multigrade: true, grade_levels: [3, 4, 5], subjects: ['math'], local_materials: ['cardboard'], cover_hue: 25, cover_emoji: '🍕', duration_minutes: 60, age: 10 * day, view_count: 2210 },
    { id: 'a_bamboo_sound', creator_id: 'u_creator', title: 'ระนาดไม้ไผ่ ทดลองเรื่องเสียงสูง-ต่ำ', description: 'ตัดไม้ไผ่ความยาวต่างกัน เคาะฟังเสียง สรุปความสัมพันธ์ความยาวกับระดับเสียง บูรณาการดนตรีพื้นบ้าน', category_type: 'handson', price_paid_coins: 0, is_multigrade: true, grade_levels: [3, 4, 5, 6], subjects: ['science', 'art'], local_materials: ['bamboo'], cover_hue: 80, cover_emoji: '🎋', duration_minutes: 60, age: 2 * day, view_count: 640 },
    { id: 'a_eng_fruit', creator_id: 'u_nok', title: 'ใบงานคำศัพท์ผลไม้ภาษาอังกฤษ', description: 'ใบงานจับคู่ภาพ-คำ ผลไม้ไทย 12 ชนิด พร้อมบัตรคำตัดเล่นเกม Bingo ในห้อง', category_type: 'worksheet', price_paid_coins: 15, allow: true, is_multigrade: false, grade_levels: [1, 2, 3], subjects: ['english'], local_materials: [], cover_hue: 330, cover_emoji: '🥭', duration_minutes: 30, age: 4 * 60, view_count: 305 },
    { id: 'a_clay_map', creator_id: 'u_creator', title: 'แผนที่ชุมชนจากดินเหนียว', description: 'เด็กเดินสำรวจชุมชนแล้วปั้นแบบจำลองแผนที่ 3 มิติจากดินเหนียว ฝึกทิศ สัญลักษณ์ และการทำงานกลุ่มคละชั้น', category_type: 'handson', price_paid_coins: 35, allow: true, is_multigrade: true, grade_levels: [4, 5, 6], subjects: ['social', 'art'], local_materials: ['clay', 'leaf_seed'], cover_hue: 30, cover_emoji: '🗺️', duration_minutes: 90, age: 8 * day, view_count: 770 },
    { id: 'a_butterfly', creator_id: 'u_dang', title: 'ใบงานวงจรชีวิตผีเสื้อ', description: 'ใบงานตัด-แปะ เรียงลำดับวงจรชีวิตผีเสื้อ พร้อมแบบบันทึกการสังเกตหนอนจริงในสวนโรงเรียน', category_type: 'worksheet', price_paid_coins: 0, is_multigrade: false, grade_levels: [2, 3, 4], subjects: ['science'], local_materials: ['leaf_seed'], cover_hue: 280, cover_emoji: '🦋', duration_minutes: 40, age: 12 * day, view_count: 860 },
    { id: 'a_puppet', creator_id: 'u_nok', title: 'หุ่นมือเศษผ้าเล่าเรื่อง', description: 'ประดิษฐ์หุ่นมือจากเศษผ้าและถุงเท้าเก่า แล้วให้เด็กแต่งเรื่องเล่าเป็นกลุ่ม ฝึกพูด ฟัง และความคิดสร้างสรรค์', category_type: 'media', price_paid_coins: 20, allow: true, is_multigrade: true, grade_levels: [1, 2, 3, 4], subjects: ['thai', 'art'], local_materials: ['fabric'], cover_hue: 350, cover_emoji: '🧦', duration_minutes: 60, age: 30, view_count: 120 },
    { id: 'a_clock_canva', creator_id: 'u_dang', title: 'ใบงานเวลาและนาฬิกา (Canva Template)', description: 'แม่แบบ Canva แก้ไขได้ 10 หน้า อ่านเวลา บอกเวลา นาฬิกากระดาษลังหมุนเข็มได้ พร้อมเฉลย', category_type: 'worksheet', price_paid_coins: 50, allow: false, is_multigrade: false, grade_levels: [2, 3], subjects: ['math'], local_materials: ['cardboard'], cover_hue: 210, cover_emoji: '⏰', duration_minutes: 45, age: 5 * day, view_count: 450 },
    { id: 'a_market', creator_id: 'u_creator', title: 'ตลาดนัดจำลอง ซื้อ-ขาย-ทอนเงิน', description: 'จำลองตลาดในห้องเรียน ใช้กระดาษลังทำร้าน ใบไม้เป็นสินค้า เด็กโตเป็นแม่ค้า เด็กเล็กเป็นลูกค้า ฝึกบวกลบเงินจริง', category_type: 'handson', price_paid_coins: 0, is_multigrade: true, grade_levels: [1, 2, 3, 4, 5, 6], subjects: ['math', 'social'], local_materials: ['cardboard', 'leaf_seed'], cover_hue: 50, cover_emoji: '🛒', duration_minutes: 60, age: 20 * 60, view_count: 1150 },
    { id: 'a_draft_rocket', creator_id: 'u_creator', title: 'จรวดขวดน้ำพลังลม (ฉบับร่าง)', description: 'กำลังเขียนขั้นตอน ทดลองแรงดันอากาศด้วยขวดพลาสติกและสูบลม', category_type: 'handson', price_paid_coins: 0, is_multigrade: false, grade_levels: [5, 6], subjects: ['science'], local_materials: ['plastic_bottle'], cover_hue: 15, cover_emoji: '🚀', duration_minutes: 60, age: 2 * 60, view_count: 0 },
  ];

  const activities: Activity[] = raw.map(({ allow, age, ...a }) => {
    const allowFree = !!allow && a.price_paid_coins > 0;
    return {
      ...a,
      allow_free_coins: allowFree,
      price_free_coins: allowFree ? computeFreeCoinPrice(a.price_paid_coins) : null,
      status: a.id === 'a_draft_rocket' ? 'draft' : 'published',
      created_at: ago(age),
      objectives: [
        'ผู้เรียนอธิบายแนวคิดหลักของบทเรียนด้วยคำพูดของตนเองได้',
        'ผู้เรียนลงมือทำ สังเกต และบันทึกผลได้อย่างเป็นขั้นตอน',
        'ผู้เรียนทำงานร่วมกับเพื่อนต่างระดับชั้นได้',
      ],
      steps: [
        'นำเข้าสู่บทเรียน: ชวนเด็กสังเกตสิ่งของจริงรอบตัว ตั้งคำถามชวนคิด 5 นาที',
        'แบ่งกลุ่มคละชั้น (พี่ 1 : น้อง 2) แจกวัสดุและบัตรภารกิจ',
        'ลงมือทำตามบัตรภารกิจ ครูเดินสังเกตและถามคำถามกระตุ้น',
        'แต่ละกลุ่มนำเสนอผล 1–2 นาที เพื่อนช่วยเติม',
        'สรุปความรู้ร่วมกัน และทำใบงาน/บันทึกการเรียนรู้',
      ],
      multigrade_tips: 'ให้พี่ ป.โต เป็น "ผู้ช่วยครู" อ่านคำสั่งและจดบันทึก ส่วนน้อง ป.เล็ก รับหน้าที่นับ จัดเรียง และระบายสี ใช้ใบงาน 2 ระดับความยากในหัวข้อเดียวกัน',
      indicators: ['ว 1.2 ป.4/1 (ตัวอย่าง)', 'ค 1.1 ป.2/2 (ตัวอย่าง)', 'สมรรถนะการทำงานเป็นทีม'],
    };
  });

  const fileTypeFor = (a: Activity): ActivityFile['file_type'] =>
    a.id === 'a_clock_canva' ? 'canva' : a.id === 'a_story_anim' ? 'video' : a.category_type === 'media' ? 'ppt' : a.category_type === 'worksheet' ? 'pdf' : 'image';
  const activity_files: ActivityFile[] = activities.map((a) => {
    const t = fileTypeFor(a);
    return {
      id: `f_${a.id}`, activity_id: a.id, file_type: t,
      file_url: t === 'canva' ? '' : `mock://files/${a.id}.${t === 'ppt' ? 'pptx' : t === 'image' ? 'jpg' : t === 'video' ? 'mp4' : 'pdf'}`,
      preview_url: `mock://preview/${a.id}`,
      canva_link: t === 'canva' ? 'https://www.canva.com/design/DAFxxxxxx/view' : null,
      is_verified: true, created_at: a.created_at, file_name: `${a.title}.${t === 'ppt' ? 'pptx' : t === 'image' ? 'jpg' : t === 'video' ? 'mp4' : t === 'canva' ? 'canva' : 'pdf'}`,
    };
  });

  const rv = (id: string, user: string, act: string, rating: number, note: string, ageMin: number, cl: Partial<Review['checklist_data']> = {}): Review => ({
    id, user_id: user, activity_id: act, mission_id: null, week_id: getWeekId(new Date(now.getTime() - ageMin * 60000)), rating,
    checklist_data: { taught_for_real: true, multigrade: false, local_material: false, ...cl }, observation_note: note,
    image_evidence_urls: [], photo_hash: null, status: 'visible', created_at: ago(ageMin),
  });
  const reviews: Review[] = [
    rv('r1', 'u_pim', 'a_water_filter', 5, 'เด็ก ป.4–6 ตื่นเต้นมาก น้ำใสขึ้นจริง ใช้ถ่านจากเตาบ้านนักเรียนได้เลย ประหยัดมากค่ะ', 2 * day, { multigrade: true, local_material: true }),
    rv('r2', 'u_teacher', 'a_seed_math', 5, 'ใช้เมล็ดถั่วเขียวจากโรงอาหาร เด็ก ป.1 เข้าใจการบวกเร็วขึ้นมาก พี่ ป.2 ช่วยสอนน้องได้ดี', 3 * day, { multigrade: true, local_material: true }),
    rv('r3', 'u_nok', 'a_fraction_pizza', 4, 'สไลด์สวย ใช้ง่าย แต่ควรเพิ่มใบงานระดับง่ายสำหรับ ป.3 อีกนิด', 6 * day),
    rv('r4', 'u_pim', 'a_clay_map', 5, 'กิจกรรมนี้ทำให้เด็กรู้จักชุมชนตัวเองมากขึ้น ผู้ปกครองชมว่าเด็กเล่าเรื่องแผนที่ที่บ้าน', 4 * day, { multigrade: true, local_material: true }),
    rv('r5', 'u_dang', 'a_bamboo_sound', 4, 'ไม้ไผ่หาง่ายในหมู่บ้าน เด็กชอบเคาะเป็นเพลง แนะนำให้เตรียมเลื่อยไว้ล่วงหน้า', 1 * day, { local_material: true }),
    rv('r6', 'u_teacher', 'a_story_anim', 5, 'เด็ก ป.1 ดูจนจบโดยไม่วอกแวกเลย คำถามท้ายเรื่องช่วยให้ได้คุยเรื่องการแยกขยะต่อ', 5 * day),
    rv('r7', 'u_pim', 'a_market', 5, 'สนุกมาก ห้องรวม ป.1–6 ได้มีบทบาททุกคน พี่ ป.6 ทอนเงินคล่องมาก', 10 * 60, { multigrade: true, local_material: true }),
    rv('r8', 'u_nok', 'a_water_filter', 2, 'ไฟล์ดี แต่รีวิวนี้เป็นตัวอย่างข้อความที่ถูกรายงานเพื่อทดสอบระบบแอดมิน (สแปมโฆษณา)', 20 * 60),
  ];
  reviews[7].status = 'flagged';

  const qa_posts: QAPost[] = [];
  const q = (id: string, author: string, category: QAPost['category'], title: string, body: string, ageMin: number, extra: Partial<QAPost> = {}) =>
    qa_posts.push({ id, author_id: author, parent_id: null, category, title, body_text: body, upvotes_count: 0, is_best_answer: false, created_at: ago(ageMin), ...extra });
  const a = (id: string, parent: string, author: string, body: string, ageMin: number, votes: number, best = false) =>
    qa_posts.push({ id, author_id: author, parent_id: parent, category: qa_posts.find((x) => x.id === parent)!.category, title: null, body_text: body, upvotes_count: votes, is_best_answer: best, created_at: ago(ageMin) });

  q('q1', 'u_teacher', 'multigrade', 'สอนคณิต ป.1 กับ ป.3 พร้อมกันในห้องเดียว ทำยังไงให้ไม่วุ่น?', 'ห้องรวมชั้นของฉันมี ป.1 6 คน ป.3 5 คน สอนคณิตพร้อมกันทีไรเด็กเล็กรอนาน เด็กโตเบื่อ มีเทคนิคจัดเวลาหรือกิจกรรมแนะนำไหมคะ', 3 * day, { subjects: ['math'], grade_levels: [1, 3] });
  a('q1a1', 'q1', 'u_dang', 'ลองใช้ "สถานีหมุนเวียน" ครับ แบ่ง 3 สถานี: ครูสอนตรง / ฝึกเองด้วยใบงาน / เกมกับพี่ ทุก 15 นาทีหมุน เด็กเล็กได้ครูเต็ม ๆ เด็กโตได้ฝึกเอง', 3 * day - 60, 12, true);
  a('q1a2', 'q1', 'u_pim', 'ใช้หัวข้อเดียวกันแต่ใบงานสองระดับค่ะ เช่น เรื่องการบวก ป.1 บวกเลขหลักเดียว ป.3 โจทย์ปัญหา ทำให้สรุปท้ายคาบรวมกันได้', 2 * day, 7);
  q('q2', 'u_pim', 'local_material', 'ดินเหนียวแห้งแตกง่าย มีวิธีผสมให้ปั้นงานเด็กได้ทนขึ้นไหม', 'ทำกิจกรรมแผนที่ชุมชนแล้วงานเด็กแตกหลังตากแดด 2 วัน อยากรู้สูตรผสมที่ใช้ของในหมู่บ้านได้', 2 * day, { subjects: ['art', 'social'], grade_levels: [4, 5, 6] });
  a('q2a1', 'q2', 'u_creator', 'ผสมแกลบหรือฟางสับละเอียดลงไปประมาณ 1 ส่วนต่อดิน 4 ส่วน และผึ่งในที่ร่มก่อน 1 วันค่อยตากแดด จะลดการแตกได้มากครับ', 2 * day - 120, 15, true);
  a('q2a2', 'q2', 'u_nok', 'เคยใช้น้ำแป้งมันผสมนิดหน่อยก็ช่วยให้เนื้อดินเหนียวขึ้นค่ะ', 1 * day, 4);
  q('q3', 'u_nok', 'recommend', 'ขอแนะนำสื่อสอนภาษาอังกฤษ ป.1 ที่เด็กไม่เคยเรียนมาก่อน', 'โรงเรียนเพิ่งมีชั่วโมงอังกฤษ ป.1 เด็กยังไม่รู้จักตัวอักษรเลย อยากได้สื่อเกมหรือเพลงที่ใช้ได้ทันที', 1 * day, { subjects: ['english'], grade_levels: [1] });
  a('q3a1', 'q3', 'u_teacher', 'ใบงานคำศัพท์ผลไม้ในเว็บนี้ใช้ดีค่ะ เริ่มจากของที่เด็กกินทุกวัน แล้วเล่น Bingo ปิดท้าย', 20 * 60, 6, true);
  a('q3a2', 'q3', 'u_dang', 'เพลง ABC ทำท่าประกอบ + บัตรคำติดผนังห้อง ใช้ทุกเช้าวันละ 5 นาทีครับ', 18 * 60, 3);
  q('q4', 'u_dang', 'support', 'ปลดล็อกสื่อแล้วดาวน์โหลดซ้ำได้ที่ไหนครับ', 'เมื่อวานปลดล็อกไฟล์ไปแล้ว วันนี้หาไม่เจอว่าจะโหลดอีกรอบได้จากตรงไหน', 6 * 60, { grade_levels: [] });
  a('q4a1', 'q4', 'u_admin', 'ไปที่เมนู "ไอเดียของฉัน" > แท็บ "คลังสื่อของฉัน" > หมวด "ปลดล็อกแล้ว" ดาวน์โหลดซ้ำได้ตลอดโดยไม่เสียเหรียญเพิ่มค่ะ', 5 * 60, 9, true);
  q('q5', 'u_creator', 'multigrade', 'ใครเคยให้พี่ ป.6 เป็นผู้ช่วยครูบ้าง ได้ผลไหม', 'อยากลองให้เด็กโตช่วยดูแลน้องระหว่างทำกิจกรรมวิทย์ กลัวพี่ทำแทนน้องหมด', 90, { subjects: ['science'], grade_levels: [4, 5, 6] });

  const user_library: UserLibraryItem[] = [
    { id: 'lib1', user_id: 'u_teacher', activity_id: 'a_seed_math', access_type: 'free', unlocked_at: ago(4 * day) },
    { id: 'lib2', user_id: 'u_teacher', activity_id: 'a_story_anim', access_type: 'free_coins', unlocked_at: ago(6 * day) },
    { id: 'lib3', user_id: 'u_pim', activity_id: 'a_water_filter', access_type: 'paid_coins', unlocked_at: ago(3 * day) },
    { id: 'lib4', user_id: 'u_pim', activity_id: 'a_clay_map', access_type: 'paid_coins', unlocked_at: ago(5 * day) },
    { id: 'lib5', user_id: 'u_nok', activity_id: 'a_fraction_pizza', access_type: 'paid_coins', unlocked_at: ago(7 * day) },
  ];

  const coin_transactions: CoinTransaction[] = [
    { id: 't1', user_id: 'u_teacher', coin_type: 'paid', transaction_type: 'topup', amount: 20, balance_after: 20, reference_id: 'TOPUP-DEMO-1', created_at: ago(10 * day), note: 'เติมเหรียญ PromptPay' },
    { id: 't2', user_id: 'u_teacher', coin_type: 'free', transaction_type: 'mission_reward', amount: 75, balance_after: 75, reference_id: null, created_at: ago(8 * day), note: 'รางวัลภารกิจสัปดาห์ก่อน ๆ (สะสม)' },
    { id: 't3', user_id: 'u_teacher', coin_type: 'free', transaction_type: 'unlock', amount: -60, balance_after: 15, reference_id: 'a_story_anim', created_at: ago(6 * day), note: 'ปลดล็อกด้วยเหรียญฟรี' },
    { id: 't4', user_id: 'u_creator', coin_type: 'paid', transaction_type: 'creator_earning', amount: 15, balance_after: 15, reference_id: 'a_water_filter', created_at: ago(3 * day), note: 'ครูพิมพ์ใจ ปลดล็อกผลงาน' },
    { id: 't5', user_id: 'u_creator', coin_type: 'paid', transaction_type: 'creator_earning', amount: 35, balance_after: 50, reference_id: 'a_clay_map', created_at: ago(5 * day), note: 'ครูพิมพ์ใจ ปลดล็อกผลงาน' },
    { id: 't6', user_id: 'u_creator', coin_type: 'paid', transaction_type: 'creator_earning', amount: 50, balance_after: 100, reference_id: 'a_fraction_pizza', created_at: ago(7 * day), note: 'ครูนกน้อย ปลดล็อกผลงาน' },
    { id: 't7', user_id: 'u_creator', coin_type: 'paid', transaction_type: 'creator_earning', amount: 150, balance_after: 250, reference_id: 'a_fraction_pizza', created_at: ago(20 * day), note: 'รายได้สะสมเดือนก่อน' },
    { id: 't8', user_id: 'u_creator', coin_type: 'paid', transaction_type: 'payout', amount: -100, balance_after: 150, reference_id: 'p1', created_at: ago(15 * day), note: 'ถอนเงินเข้าบัญชี' },
    { id: 't9', user_id: 'u_nok', coin_type: 'paid', transaction_type: 'creator_earning', amount: 70, balance_after: 70, reference_id: 'a_story_anim', created_at: ago(12 * day), note: 'รายได้สะสม' },
    { id: 't10', user_id: 'u_nok', coin_type: 'paid', transaction_type: 'payout', amount: -50, balance_after: 20, reference_id: 'p2', created_at: ago(1 * day), note: 'คำขอถอนเงิน (รออนุมัติ)' },
  ];

  const payout_requests: PayoutRequest[] = [
    { id: 'p1', creator_id: 'u_creator', coin_amount: 100, cash_amount: 80, fee_amount: 20, bank_account_details: { bank: 'กรุงไทย', account_no: 'xxx-x-x1234-x', account_name: 'สมชาย นักประดิษฐ์' }, status: 'approved', processed_at: ago(14 * day), created_at: ago(15 * day) },
    { id: 'p2', creator_id: 'u_nok', coin_amount: 50, cash_amount: 40, fee_amount: 10, bank_account_details: { bank: 'ออมสิน', account_no: 'xxx-x-x5678-x', account_name: 'นกน้อย ภาษางาม' }, status: 'pending', processed_at: null, created_at: ago(1 * day) },
  ];

  const notifications: AppNotification[] = [
    { id: 'n1', user_id: 'u_teacher', kind: 'qa_answer', text: 'ครูแดง ตอบกระทู้ "สอนคณิต ป.1 กับ ป.3 พร้อมกัน..." ของคุณ', link: '#/qa/q1', is_read: false, created_at: ago(5) },
    { id: 'n2', user_id: 'u_teacher', kind: 'mission', text: 'ภารกิจสัปดาห์ใหม่มาแล้ว! 6 เล่มรอคุณอยู่บนชั้นหนังสือ', link: '#/missions', is_read: false, created_at: ago(65) },
    { id: 'n3', user_id: 'u_teacher', kind: 'system', text: 'ยินดีต้อนรับสู่ครูลงมือ ลองสำรวจ "ค้นหาจากของที่มี" ได้เลย', link: '#/activities', is_read: true, created_at: ago(2 * day) },
    { id: 'n4', user_id: 'u_creator', kind: 'unlock', text: 'ครูพิมพ์ใจ ปลดล็อก "เครื่องกรองน้ำจากขวดพลาสติก" (+15 เหรียญเติม)', link: '#/activity/a_water_filter', is_read: false, created_at: ago(3 * day) },
    { id: 'n5', user_id: 'u_creator', kind: 'review', text: 'ครูพิมพ์ใจ รีวิว "แผนที่ชุมชนจากดินเหนียว" ให้ 5 ดาว', link: '#/activity/a_clay_map', is_read: false, created_at: ago(4 * day) },
    { id: 'n6', user_id: 'u_admin', kind: 'system', text: 'มีรายงานเนื้อหาใหม่ 2 รายการ และคำขอถอนเงินรออนุมัติ 1 รายการ', link: '#/admin', is_read: false, created_at: ago(30) },
  ];

  const bookmarks: Bookmark[] = [
    { id: 'b1', user_id: 'u_teacher', activity_id: 'a_water_filter', created_at: ago(2 * day) },
    { id: 'b2', user_id: 'u_teacher', activity_id: 'a_market', created_at: ago(1 * day) },
    { id: 'b3', user_id: 'u_pim', activity_id: 'a_market', created_at: ago(1 * day) },
    { id: 'b4', user_id: 'u_nok', activity_id: 'a_water_filter', created_at: ago(1 * day) },
    { id: 'b5', user_id: 'u_dang', activity_id: 'a_fraction_pizza', created_at: ago(1 * day) },
    { id: 'b6', user_id: 'u_pim', activity_id: 'a_story_anim', created_at: ago(1 * day) },
  ];
  const follows: Follow[] = [{ id: 'fo1', follower_id: 'u_teacher', creator_id: 'u_nok', created_at: ago(9 * day) }, { id: 'fo2', follower_id: 'u_pim', creator_id: 'u_creator', created_at: ago(9 * day) }];

  return {
    users, activities, activity_files, weekly_missions: generateWeeklyMissions(week, 0, now), reviews, user_library, coin_transactions, qa_posts, payout_requests,
    notifications, follows, bookmarks,
    reports: [
      { id: 'rep1', reporter_id: 'u_pim', target_type: 'review', target_id: 'r8', reason: 'สแปม/โฆษณา', detail: 'รีวิวนี้ไม่เกี่ยวกับกิจกรรม', request_refund: false, status: 'open', created_at: ago(18 * 60) },
      { id: 'rep2', reporter_id: 'u_nok', target_type: 'activity', target_id: 'a_fraction_pizza', reason: 'ไฟล์ชำรุด/เปิดไม่ได้', detail: 'สไลด์หน้า 12–15 ภาพไม่ขึ้น', request_refund: true, status: 'open', created_at: ago(6 * 60) },
    ],
    qa_votes: [],
    mission_claims: [],
    mission_events: [],
  };
}

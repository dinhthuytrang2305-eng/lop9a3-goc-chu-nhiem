// Dữ liệu riêng của học sinh: hồ sơ hướng nghiệp (career/{mã HS}, cô xem được) và sổ tay riêng (rieng/{mã HS}, chỉ em xem được trên web).
// Nếu quy tắc bảo mật mới chưa được dán vào Firebase thì phần mới được giữ tạm trên máy của em, và tự chuyển lên web khi đã có quy tắc.
import { setDoc, serverTimestamp } from '../firebase.js';
import { getOne, ref } from './store.js';

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch { return {}; } };
const write = (k, v) => { try { if (v && Object.keys(v).length) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* máy không cho lưu */ } };
const denied = (e) => e?.code === 'permission-denied';

// ---------- Hồ sơ hướng nghiệp ----------
const NEW_FIELDS = ['saved', 'passed', 'done', 'interview'];
const careerKey = (sid) => `huong-nghiep:${sid}`;
export async function getCareer(sid) {
  const server = (await getOne('career', sid)) || {};
  return { ...server, ...read(careerKey(sid)) };
}
/** Lưu một phần hồ sơ hướng nghiệp. Trả về 'may' nếu phần mới phải giữ tạm trên máy. */
export async function saveCareer(user, patch) {
  const sid = user.studentId; const key = careerKey(sid); const local = read(key);
  const { id, isSample, ...cur } = (await getOne('career', sid)) || {};
  const base = { uid: user.uid, studentId: sid, name: user.displayName, updatedAt: serverTimestamp() };
  try {
    await setDoc(ref('career', sid), { ...cur, ...local, ...patch, ...base });
    write(key, null); return 'web';
  } catch (e) {
    const extra = Object.fromEntries(Object.entries(patch).filter(([k]) => NEW_FIELDS.includes(k)));
    if (!denied(e) || !(Object.keys(extra).length || Object.keys(local).length)) throw e;
    const old = Object.fromEntries(Object.entries(patch).filter(([k]) => !NEW_FIELDS.includes(k)));
    if (Object.keys(old).length) await setDoc(ref('career', sid), { ...cur, ...old, ...base });
    write(key, { ...local, ...extra }); return 'may';
  }
}

// ---------- Sổ tay riêng ----------
const boxKey = (sid) => `so-tay:${sid}`;
const FIELDS = ['jar', 'safe', 'future'];
const pick = (o) => Object.fromEntries(FIELDS.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));
const merge = (server, local) => ({ ...server, ...local, jar: [...new Set([...(server.jar || []), ...(local.jar || [])])] });
async function readBox(sid) {
  const local = read(boxKey(sid)); let server = {}; let where = 'web';
  try { server = pick(await getOne('rieng', sid)); } catch (e) { if (!denied(e)) throw e; where = 'may'; }
  return { box: merge(server, local), where, pending: where === 'web' && Object.keys(local).length > 0 };
}
/** Đọc sổ tay riêng: { jar: [chuỗi], safe: {…}, future: { text, openOn } }, kèm where = 'web' | 'may'. */
export async function loadBox(user) {
  const r = await readBox(user.studentId);
  return r.pending ? updateBox(user, (b) => b) : { ...r.box, where: r.where };
}
/** Sửa sổ tay: luôn đọc bản mới nhất rồi mới sửa, để tab hoặc máy khác đang mở không bị ghi đè. */
export async function updateBox(user, change) {
  const sid = user.studentId; const r = await readBox(sid); const data = pick(change({ ...r.box }));
  if (data.jar) data.jar = [...new Set(data.jar)];
  if (r.where === 'web') {
    try { await setDoc(ref('rieng', sid), { ...data, updatedAt: serverTimestamp() }); write(boxKey(sid), null); return { ...data, where: 'web' }; } catch (e) { if (!denied(e)) throw e; }
  }
  write(boxKey(sid), data); return { ...data, where: 'may' };
}
export const boxNote = (where) => (where === 'may' ? '🔒 Đang lưu trên máy này. Đổi máy khác sẽ chưa thấy.' : '🔒 Riêng tư: trên web chỉ em mở được, cô và các bạn không xem được.');

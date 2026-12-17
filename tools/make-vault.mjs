// MarkGoong 금고(vault.json) 만들기
// GitHub 토큰을 비밀번호로 암호화해서 vault.json에 넣는다. 웹에서는 비밀번호만 넣으면 토큰이 풀린다.
// 사용: node tools/make-vault.mjs  (토큰과 비밀번호는 화면에 보이지 않게 입력)
import { webcrypto as crypto } from "node:crypto";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const OWNER = process.env.MG_OWNER || "byone8";
const REPO = process.env.MG_REPO || "markgoong-data";
const PATH = "markgoong-data.json";
const BRANCH = "main";
const ITER = 600000;

function askHidden(q) {
  return new Promise((res) => {
    process.stdout.write(q);
    const s = process.stdin;
    let v = "";
    s.setRawMode?.(true); s.resume(); s.setEncoding("utf8");
    const on = (ch) => {
      for (const c of ch) {
        if (c === "\r" || c === "\n") { s.setRawMode?.(false); s.pause(); s.off("data", on); process.stdout.write("\n"); return res(v); }
        if (c === "\u0003") { process.stdout.write("\n"); process.exit(1); }
        if (c === "\u007f" || c === "\b") { v = v.slice(0, -1); continue; }
        v += c;
      }
    };
    s.on("data", on);
  });
}
const b64 = (u8) => Buffer.from(u8).toString("base64");

const token = (await askHidden("GitHub 토큰 붙여넣기 (화면에 안 보여요): ")).trim();
if (!token) { console.log("토큰이 비어 있어요."); process.exit(1); }

// 토큰이 데이터 저장소를 읽고 쓸 수 있는지 확인
const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}`, { headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" } });
if (!r.ok) { console.log(`토큰으로 ${OWNER}/${REPO} 저장소를 열지 못했어요 (HTTP ${r.status}). 저장소 선택과 권한을 확인하세요.`); process.exit(1); }
const info = await r.json();
if (!info.permissions?.push) { console.log("이 토큰은 쓰기 권한이 없어요. Contents 권한을 'Read and write'로 만드세요."); process.exit(1); }

const pw = await askHidden("새 비밀번호 (10자 이상 권장): ");
if (pw.length < 8) { console.log("비밀번호는 8자 이상이어야 해요."); process.exit(1); }
if (pw !== await askHidden("비밀번호 한 번 더: ")) { console.log("두 비밀번호가 달라요."); process.exit(1); }

const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITER }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(token)));

const vault = { v: 1, owner: OWNER, repo: REPO, path: PATH, branch: BRANCH, kdf: "PBKDF2-SHA256", iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "vault.json");
writeFileSync(out, JSON.stringify(vault, null, 1) + "\n");
console.log("vault.json을 만들었어요: " + out);

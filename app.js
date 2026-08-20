// ==========================================
// 1. ตั้งค่า URL และระบบเสียง Web Audio API (วางบนสุด)
// ==========================================
const API_URL = "https://script.google.com/macros/s/AKfycbyO9OIiyE2RWNboQ2sy-pAu2ischdB3uOVKTj5St934BveSYbHzvoFagI9fSNxQ5_FHMw/exec";

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// เสียงตึ๊กๆ ตอนชื่อกำลังวิ่งสุ่ม
function playTickSound() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(600, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.05);
  
  gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.05);
}

// เสียง Fanfare ตอนจับได้ผู้โชคดี
function playWinSound() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const notes = [523.25, 659.25, 783.99, 1046.50]; // โน้ต C5, E5, G5, C6
  notes.forEach((freq, index) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime + index * 0.1);
    
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime + index * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + index * 0.1 + 0.4);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start(audioCtx.currentTime + index * 0.1);
    osc.stop(audioCtx.currentTime + index * 0.1 + 0.4);
  });
}

// ==========================================
// 2. ประกาศตัวแปรและดึง Element จาก HTML
// ==========================================
let candidates = [];
const displayName = document.getElementById('displayName');
const displayPhone = document.getElementById('displayPhone');
const candidateCount = document.getElementById('candidateCount');
const fetchBtn = document.getElementById('fetchBtn');
const drawBtn = document.getElementById('drawBtn');
const resetBtn = document.getElementById('resetBtn');
const slotBox = document.querySelector('.slot-box');

// ==========================================
// 3. ฟังก์ชันดึงรายชื่อผู้มีสิทธิ์ลุ้นรางวัล (GET)
// ==========================================
async function loadCandidates() {
  if (!fetchBtn) return;
  fetchBtn.disabled = true;
  fetchBtn.innerText = "กำลังโหลด...";
  try {
    const response = await fetch(API_URL);
    const data = await response.json();
    candidates = data.candidates || [];
    
    if (candidateCount) candidateCount.innerText = candidates.length;
    
    if (candidates.length === 0) {
      if (displayName) displayName.innerText = "ไม่มีรายชื่อ";
      if (displayPhone) displayPhone.innerText = "---";
    } else {
      if (displayName) displayName.innerText = "Ready!";
      if (displayPhone) displayPhone.innerText = "---";
    }
  } catch (err) {
    alert("ดึงข้อมูลไม่สำเร็จ");
  } finally {
    fetchBtn.disabled = false;
    fetchBtn.innerText = "🔄 อัปเดตรายชื่อ";
  }
}

// ==========================================
// 4. ฟังก์ชันสุ่มรางวัลพร้อมเสียง Effect
// ==========================================
async function startDraw() {
  if (candidates.length === 0) {
    alert("ไม่มีรายชื่อผู้มีสิทธิ์ลุ้นรางวัล");
    return;
  }

  drawBtn.disabled = true;
  if (slotBox) {
    slotBox.classList.remove('has-winner');
    slotBox.classList.add('is-drawing');
  }
  if (fetchBtn) fetchBtn.disabled = true;
  if (resetBtn) resetBtn.disabled = true;

  let counter = 0;
  const totalFrames = 30; // จำนวนรอบที่ชื่อวิ่งสุ่มก่อนหยุด

  const interval = setInterval(async () => {
    const randomIndex = Math.floor(Math.random() * candidates.length);
    const currentCandidate = candidates[randomIndex];

    displayName.innerText = currentCandidate.nickname;
    if (displayPhone) displayPhone.innerText = currentCandidate.phone;

    // 🔊 เล่นเสียงตึ๊กๆ ตอนชื่อเปลี่ยน
    playTickSound();

    counter++;
    if (counter >= totalFrames) {
      clearInterval(interval);

      if (slotBox) {
        slotBox.classList.remove('is-drawing');
        slotBox.classList.add('has-winner');
      }

      // 🔊 เล่นเสียงฉลองเมื่อได้ผู้ชนะ
      playWinSound();

      // 🎉 โปรย confetti ตอนประกาศผู้ชนะ (ใช้ library ที่หน้า admin โหลดไว้)
      if (typeof confetti === 'function') {
        const end = Date.now() + 900;
        const colors = ['#facc15', '#a855f7', '#22d3ee', '#ffffff'];
        (function frame() {
          confetti({ particleCount: 5, angle: 60, spread: 62, origin: { x: 0 }, colors });
          confetti({ particleCount: 5, angle: 120, spread: 62, origin: { x: 1 }, colors });
          if (Date.now() < end) requestAnimationFrame(frame);
        })();
      }

      const winner = currentCandidate;
      
      // ส่งข้อมูลผู้ชนะไปบันทึกที่ Google Sheet (markWon)
      try {
        await fetch(API_URL, {
          method: 'POST',
          body: JSON.stringify({
            action: 'markWon',
            nickname: winner.nickname,
            phone: winner.phone
          })
        });
      } catch (err) {
        console.error("ไม่สามารถอัปเดตสถานะผู้ชนะได้", err);
      } finally {
        drawBtn.disabled = false;
        if (fetchBtn) fetchBtn.disabled = false;
        if (resetBtn) resetBtn.disabled = false;
        
        // ตัดผู้ชนะออกจากรายการชั่วคราว
        candidates = candidates.filter(c => c.phone !== winner.phone);
        if (candidateCount) candidateCount.innerText = candidates.length;
      }
    }
  }, 100);
}

// ==========================================
// 5. ปุ่มกด Event Listeners ต่างๆ (วางท้ายสุด)
// ==========================================
if (fetchBtn) {
  fetchBtn.addEventListener('click', loadCandidates);
}

if (drawBtn) {
  drawBtn.addEventListener('click', startDraw);
}

// โค้ดสำหรับปุ่ม Reset
if (resetBtn) {
  resetBtn.addEventListener('click', async () => {
    if (confirm("คุณแน่ใจหรือไม่ว่าต้องการรีเซ็ตสถานะผู้ได้รับรางวัลทั้งหมดกลับมาสุ่มใหม่?")) {
      resetBtn.disabled = true;
      resetBtn.innerText = "กำลังรีเซ็ต...";
      try {
        const response = await fetch(API_URL, {
          method: 'POST',
          body: JSON.stringify({ action: 'reset' })
        });
        const res = await response.json();
        if (res.status === 'success') {
          alert("รีเซ็ตสถานะทุกคนเรียบร้อยแล้ว!");
          loadCandidates(); // ดึงรายชื่อใหม่ทันที
        } else {
          alert("เกิดข้อผิดพลาด: " + res.message);
        }
      } catch (err) {
        alert("ไม่สามารถเชื่อมต่อกับระบบรีเซ็ตได้");
      } finally {
        resetBtn.disabled = false;
        resetBtn.innerText = "⚠️ รีเซ็ตการสุ่ม";
      }
    }
  });
}

// ดึงข้อมูลรายชื่อทันทีเมื่อเปิดหน้า admin
loadCandidates();

// ==========================================
// ระบบลงทะเบียนจาก index.html
// ==========================================

const regForm = document.getElementById("regForm");
const submitBtn = document.getElementById("submitBtn");
const statusMessage = document.getElementById("statusMessage");

if (regForm) {
  regForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nickname = document.getElementById("nickname").value.trim();
    const phone = document.getElementById("phone").value.trim();

    // ตรวจเบอร์มือถือ 10 หลัก
    if (!/^0\d{9}$/.test(phone)) {
      statusMessage.innerText = "❌ กรุณากรอกเบอร์โทรศัพท์ 10 หลัก";
      statusMessage.style.color = "#f87171";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerText = "กำลังลงทะเบียน...";

    statusMessage.innerText = "กำลังบันทึกข้อมูล...";
    statusMessage.style.color = "#cbd5e1";

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({
          action: "register",
          nickname: nickname,
          phone: phone
        })
      });

      const result = await response.json();

      if (result.status === "success") {
        statusMessage.innerText = "🎉 " + result.message;
        statusMessage.style.color = "#4ade80";

        // ล้างฟอร์มหลังลงทะเบียนสำเร็จ
        regForm.reset();

      } else {
        statusMessage.innerText = "❌ " + result.message;
        statusMessage.style.color = "#f87171";
      }

    } catch (err) {
      console.error(err);

      statusMessage.innerText = "❌ ไม่สามารถเชื่อมต่อระบบได้";
      statusMessage.style.color = "#f87171";

    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = "ลงทะเบียน";
    }
  });
}
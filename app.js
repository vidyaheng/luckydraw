// ใส่ URL ที่ได้จากการ Deploy Google Apps Script ที่นี่
const API_URL = "https://script.google.com/macros/s/AKfycbyO9OIiyE2RWNboQ2sy-pAu2ischdB3uOVKTj5St934BveSYbHzvoFagI9fSNxQ5_FHMw/exec";

// ==================== หน้าลงทะเบียน (index.html) ====================
const regForm = document.getElementById('regForm');
if (regForm) {
  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const nickname = document.getElementById('nickname').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const submitBtn = document.getElementById('submitBtn');
    const statusMsg = document.getElementById('statusMessage');

    if (phone.length !== 10) {
      alert("กรุณากรอกเบอร์โทรศัพท์ให้ครบ 10 หลัก");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerText = "กำลังบันทึก...";
    statusMsg.innerText = "";

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({ action: 'register', nickname, phone })
      });
      const res = await response.json();

      if (res.status === 'success') {
        statusMsg.style.color = '#4ade80';
        statusMsg.innerText = "🎉 ลงทะเบียนสำเร็จ! ขอให้โชคดีครับ";
        regForm.reset();
      } else {
        statusMsg.style.color = '#f87171';
        statusMsg.innerText = res.message || "เกิดข้อผิดพลาด";
      }
    } catch (err) {
      statusMsg.style.color = '#f87171';
      statusMsg.innerText = "ไม่สามารถเชื่อมต่อระบบได้";
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerText = "ลงทะเบียน";
    }
  });
}

// ==================== หน้าจับรางวัล (admin.html) ====================
const drawBtn = document.getElementById('drawBtn');
if (drawBtn) {
  let candidates = [];
  const displayName = document.getElementById('displayName');
  const displayPhone = document.getElementById('displayPhone');
  const candidateCount = document.getElementById('candidateCount');
  const fetchBtn = document.getElementById('fetchBtn');

  // ฟังก์ชันดึงข้อมูลรายชื่อที่ยังไม่ได้รางวัล
  async function loadCandidates() {
    fetchBtn.disabled = true;
    fetchBtn.innerText = "กำลังโหลด...";
    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      candidates = data.candidates || [];
      candidateCount.innerText = candidates.length;
      
      if (candidates.length === 0) {
        displayName.innerText = "ไม่มีรายชื่อ";
        displayPhone.innerText = "---";
      } else {
        displayName.innerText = "Ready!"; // เพิ่มบรรทัดนี้
        displayPhone.innerText = "---";
      }
    } catch (err) {
      alert("ดึงข้อมูลไม่สำเร็จ");
    } finally {
      fetchBtn.disabled = false;
      fetchBtn.innerText = "🔄 อัปเดตรายชื่อ";
    }
  }

  fetchBtn.addEventListener('click', loadCandidates);
  loadCandidates(); // โหลดครั้งแรกทันทีที่เปิดหน้า

  // ฟังก์ชันซ่อนเบอร์โทรบางหลัก
  function formatPhone(phone) {
    if (!phone || phone.length < 10) return phone;
    return phone.substring(0, 3) + "-XXX-" + phone.substring(6);
  }

  // Animation สุ่มรางวัล
  drawBtn.addEventListener('click', () => {
    if (candidates.length === 0) {
      alert("ไม่มีรายชื่อเหลือให้สุ่มแล้ว!");
      return;
    }

    drawBtn.disabled = true;
    fetchBtn.disabled = true;

    let counter = 0;
    const totalSpeed = 3000; // ระยะเวลาสุ่ม 3 วินาที
    const intervalTime = 50;

    const interval = setInterval(() => {
      const randomIdx = Math.floor(Math.random() * candidates.length);
      displayName.innerText = candidates[randomIdx].nickname;
      displayPhone.innerText = formatPhone(candidates[randomIdx].phone);
      counter += intervalTime;

      if (counter >= totalSpeed) {
        clearInterval(interval);
        
        // เลือกผู้ชนะจริง
        const winnerIndex = Math.floor(Math.random() * candidates.length);
        const winner = candidates[winnerIndex];

        displayName.innerText = winner.nickname;
        displayPhone.innerText = formatPhone(winner.phone);

        // จุดพลุฉลอง Confetti
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 }
        });

        // ตัดรายชื่อออกจากฝั่ง Client
        candidates.splice(winnerIndex, 1);
        candidateCount.innerText = candidates.length;

        // บันทึกลง Google Sheet
        fetch(API_URL, {
          method: 'POST',
          body: JSON.stringify({
            action: 'markWon',
            nickname: winner.nickname,
            phone: winner.phone,
            prizeName: 'Lucky Prize'
          })
        });

        drawBtn.disabled = false;
        fetchBtn.disabled = false;
      }
    }, intervalTime);
  });
}

// ... (โค้ดเดิมที่มีอยู่แล้วใน app.js) ...


// --- โค้ดสำหรับปุ่ม Reset (วางไว้ล่างสุด) ---
const resetBtn = document.getElementById('resetBtn');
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
        }
      } catch (err) {
        alert("ไม่สามารถรีเซ็ตได้");
      } finally {
        resetBtn.disabled = false;
        resetBtn.innerText = "⚠️ รีเซ็ตการสุ่ม";
      }
    }
  });
}
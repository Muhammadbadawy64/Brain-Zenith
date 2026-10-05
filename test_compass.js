require('dotenv').config({ path: '.env.local' });
async function test() {
  const req = new Request('http://localhost:3000/api/ai/compass-summary', {
    method: 'POST',
    body: JSON.stringify({
      answers: {
        "q1": "بحب البرمجة جدا ونفسي اتعلمها عشان ابني مشاريع تفيد الناس",
        "q2": "بتهرب من المذاكرة الطويلة",
        "q3": "انا خايف من الفشل",
        "q4": "المشتتات زي السوشيال ميديا",
        "q5": "اركز اكتر واقلل موبايل",
        "q6": "شغفي في اني اشوف حاجة بتتبني قدامي",
        "q7": "مفيش",
        "q8": "اني ابدا حالا بدون تاجيل",
        "q9": "اني التزم بجدول يومي"
      }
    })
  });
  
  const { POST } = require('./src/app/api/ai/compass-summary/route.ts');
  const res = await POST(req);
  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}
test();

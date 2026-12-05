# Effect pictures the owner makes with Gemini (ภาพเอฟเฟกต์ที่เจ้าของงานสร้างด้วย Gemini)

## วิธีทั่วไป (ทุกภาพในไฟล์นี้)
- **พื้นหลังดำสนิท** (#000000) ห้ามเป็นลายตารางหมากรุก (ลายนั้นเป็นภาพปลอม ไม่ได้ใส) เกมจะใช้โหมด "แสงบวก"
  ทำให้สีดำหายไปเอง เหลือแต่ไฟ
- ไม่มีตัวละคร ไม่มีตัวหนังสือ ไม่มีกรอบ ไม่มีพื้น/ฉากหลัง
- บันทึกเป็น `.png` (หรือ `.webp`) แล้ววางในโฟลเดอร์ `assets/fx/` ด้วยชื่อตามตาราง จากนั้นบอก Claude
- เลือกภาพที่ไฟ "ไม่ชนขอบภาพ" (มีที่ว่างดำรอบๆ) ไม่งั้นจะเห็นรอยตัดตอนเกมหมุนภาพ

## ภาพที่ขอ: อุกกาบาตนักเวท (Meteor)
| ไฟล์ | ขนาด | คืออะไร | จำเป็นไหม |
| --- | --- | --- | --- |
| `assets/fx/meteor_head.png` | 1024×1024 | **ลูกไฟกลม** ตรงกลางภาพ (กินพื้นที่ประมาณ 60% ของภาพ) แกนขาวเหลืองร้อน ห่อด้วยเปลวไฟส้มเป็นลิ้นๆ รอบลูก เหมือนภาพอ้างอิง `docs/art/refs/fireball-2-sphere.png` | **ต้องมี** |
| `assets/fx/meteor_comet.png` | 1536×1024 | **ลูกไฟพร้อมหาง** หัวอยู่ด้านขวาล่าง หางพุ่งไปทางซ้ายบน (เอียงประมาณ 40°) หางเป็นเปลวไฟหลายเส้น ปลายหางเป็นควันดำ มีสะเก็ดไฟ เหมือน `fireball-1-trail.png` / `fireball-3-comet.png` | ดีถ้ามี |

ภาพอ้างอิงทั้งหมดอยู่ใน `docs/art/refs/` (แนบให้ Gemini ดูด้วยได้)

### Prompt สำหรับ Gemini (copy ไปใช้ได้เลย แนบภาพอ้างอิงไปด้วย)

**meteor_head.png**
```
A single fireball sphere for a 2D game visual effect, centered, filling about 60% of a square 1024x1024 image.
A white-hot yellow core inside a glowing orange sphere, wrapped in swirling tongues of flame that lick outward,
bright orange and yellow with deep red edges, a few small sparks. Painterly anime game VFX style, high contrast,
glowing. Pure solid black background (#000000), no checkerboard, no ground, no text, no frame.
The flames must not touch the image edges. Match the look of the attached reference.
```

**meteor_comet.png**
```
A flaming meteor (comet) for a 2D game visual effect on a wide 1536x1024 image. The round fireball head is in the
lower-right area; its tail streams toward the upper-left at about 40 degrees. The tail is made of many separate
flame wisps that get thinner and redder, ending in dark grey smoke, with glowing embers flying off.
White-yellow hot core in the head, orange flames, deep red and smoke at the end. Painterly anime game VFX style,
glowing. Pure solid black background (#000000), no checkerboard, no ground, no text, no frame.
Nothing touches the image edges. Match the look of the attached references.
```

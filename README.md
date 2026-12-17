# GloriWell — Jewellery Store (Next.js + MongoDB)

## Local par chalana
```
npm install
npm run seed      # demo products + default settings database mein daalta hai
npm run dev       # http://localhost:5173
```
Login: http://localhost:5173/login — customer aur admin dono yahin se login karte hain. Agar account ka role "admin" hai to seedha admin dashboard khulta hai, warna customer apne "My account" page par jata hai. Alag admin login page kahin nazar nahi aata.
- Pehli dafa: jab database mein koi admin na ho, `.env.local` wale `ADMIN_EMAIL` / `ADMIN_PASSWORD` se admin account khud ban jata hai. Login ke baad Admin → Customers → apna password (chabi icon) badal lein.
- Aur admin banane hain: Admin → Customers → "Add account" (role Admin), ya kisi customer ke saamne shield icon dabayein (unhein ek dafa dobara login karna hoga).

## Vercel par live karna
1. Code GitHub par push karein, Vercel mein "Import Project".
2. Vercel > Settings > Environment Variables mein ye daalein:
   - `MONGODB_URI` — MongoDB Atlas ki connection string
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `AUTH_SECRET` (lambi random string)
   - `NEXT_PUBLIC_SITE_URL` — aapka domain, e.g. `https://gloriwell.pk`
   - `MONGODB_DB=gloriwell`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: saari photos Cloudinary par jayengi. Secret chahein to Admin → Settings → Cloudinary form mein bhi daal sakte hain.
   - `BREVO_API_KEY`, `MAIL_FROM_EMAIL` (Brevo mein verified sender), `MAIL_FROM_NAME`, `ADMIN_NOTIFY_EMAIL`: emails ke liye
   - `BLOB_READ_WRITE_TOKEN`: sirf tab jab Cloudinary na ho (Vercel > Storage > Blob)
3. Atlas mein demo data chahiye to local `.env.local` mein Atlas string daal kar ek dafa `npm run seed` chalayein.
4. Atlas > Network Access mein `0.0.0.0/0` allow karein (Vercel ke IPs fixed nahi hote).

## Admin panel mein kya hai
- **Products** — photos upload, colour variants, stock, sale price. "Try-on" mein photo daalein to background khud remove hota hai aur dummy par preview + size/position sliders milte hain.
- **3D** — har product ka "Photo 3D" viewer khud ban jata hai. `MESHY_API_KEY` ho to photo upload hote hi AI asli 3D model (GLB) banata hai (2–5 min) aur product page par 360° + AR view aa jata hai. Apna .glb bhi upload kar sakte hain.
- **Orders** — status (Awaiting payment → Confirmed → Shipped → Delivered), customer ka payment screenshot, WhatsApp button, aur customer ad se aaya tha ya nahi + order se pehle us ne kya kya dekha.
- **Ad visitors** — Facebook/Instagram ad se aane wale har visitor ki har action (dekha, try-on kiya, cart mein dala, checkout, kharida).
- **Discounts** — % ya Rs off codes, minimum order, limit, expiry.
- **Settings** — Meta Pixel ID + Conversions API token, EasyPaisa / JazzCash / Bank account details, COD, delivery fee, free delivery limit, WhatsApp, announcement bar.

## Meta Pixel
Settings mein Pixel ID daalein. Behtar tracking ke liye Events Manager se "Conversions API access token" bhi daalein — phir events server se bhi jaate hain (iPhone / ad-blocker wale visitors bhi count hote hain, browser + server events dedupe hote hain).
Events: PageView, ViewContent, Search, AddToCart, InitiateCheckout, AddPaymentInfo, Purchase (+ custom TryOn, View3D).
Ad links mein Meta khud `fbclid` lagata hai; behtar reporting ke liye ad URL mein `?utm_source=facebook&utm_campaign={{campaign.name}}&utm_content={{ad.name}}` bhi daal dein.

## Hero ring / haath
Hero ki ring aap ki asli photo se kaati gayi hai (`public/hero/ring-*.png`), design bilkul wahi hai. Haath aap ki asli photo hai (`public/hero/hand.webp`, original `scripts/source/hand-original.jpg`). Photo badalni ho to: `TOL=9 node scripts/cutout-hand.mjs photo.jpg public/hero/hand.webp left top width height`, phir `components/store/HandSVG.tsx` mein `RING_ANCHOR` / `WRIST` ko nayi photo ke hisaab se set karein.
Nayi product photo ka cut-out banana ho: `node scripts/cutout.mjs input.jpg output.png`

## 360° video aur hero video
- **Product 360°:** Admin → Products → product kholein → "360° video (best)" → video chunein. Start/End se sirf ek poora chakkar chunein, Zoom se jewellery ko frame mein bara karein → "Create frames" → **Save**. Product page par "360°" tab khud khul jata hai; customer ungli se ghuma sakta hai.
- **Hero video:** Admin → Settings → "Home page hero video" → video chunein → Create frames → **Save**. Homepage ka hero scroll ke saath video chalata hai. Hatane ke liye dustbin icon dabakar Save karein — purana photo wala hero wapas aa jayega.
- Frames aap ke browser mein bante hain (Vercel par bhi chalta hai). Video MP4 ho, aur WhatsApp se compress na hui ho.

## Emails (Brevo)
Brevo ki API key aur verified sender `.env` mein daal kar server restart karein. Admin → Settings → "Send me a test email" se check karein.
Khud-ba-khud jane wali emails:
- customer ko order confirmation (payment details ke saath);
- status update: payment received, confirmed, shipped (note mein tracking no. likhein, email mein chala jata hai), delivered, cancelled;
- aap ko naya order aur payment screenshot ki khabar;
- welcome email aur "Forgot password" ka reset link.
Customer ne checkout par email na di ho to usay email nahi jati.

## Photos (Cloudinary)
Cloudinary set ho to har nayi upload wahan jati hai. Purani local `/uploads` wali photos waisi hi chalti rahengi.


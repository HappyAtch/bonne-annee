const cv = document.getElementById('scene'), g = cv.getContext('2d');
let W, H, D, debut = null, dernier = 0, feux = [];
function taille() {
  D = Math.min(devicePixelRatio || 1, 2);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * D; cv.height = H * D;
}
addEventListener('resize', taille); taille();
document.getElementById('revoir').onclick = () => { debut = null; feux = []; };

// Chemin de la montagne
const P = [[-900,665],[40,650],[180,600],[300,540],[420,470],[540,390],[640,300],[700,230],[870,230],[1000,430],[1900,620]];
function Y(x) {
  for (let i = 1; i < P.length; i++) if (x <= P[i][0]) {
    const [a, b] = P[i-1], [c, d] = P[i];
    return b + (d - b) * (x - a) / (c - a);
  }
  return 620;
}

// Postures : [buste, bras1, avant-bras1, bras2, avant-bras2, cuisse1, tibia1, cuisse2, tibia2]
const POSES = {
  garde:   [.15, .7,2.4, .3,2.2, .5,0, -.5,-.6],
  poing:   [.4, 1.55,1.57, -.4,1.8, .8,0, -.7,-.7],
  pied:    [-.5, .9,2.3, -.8,-.4, 1.9,1.9, -.1,0],
  blocage: [-.15, 1.9,3, 1.5,2.8, .6,.1, -.4,-.5],
  accroupi:[.5, .9,2.2, .4,2, 1.4,-.2, -.2,-1.6],
  balayage:[.7, .2,-.2, 1.2,1, 1.4,1.4, .9,-1.4],
  volant:  [-.6, 1.5,1.6, -1.2,-1.6, 1.6,1.6, .8,-1],
  victoire:[0, 2.6,3.1, -.6,.8, .4,0, -.4,0]
};
const melange = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// Foulée de sprinter : genoux hauts, talon sous la fesse, bras à angle droit
function courir(p) {
  const jambe = (q) => { const c = .35 + 1.1*Math.sin(q); return [c, c - .25 - 1.9*Math.max(0, Math.cos(q))]; };
  const bras = (q) => { const a = -1.25*Math.sin(q); return [a, a + 1.6]; };
  return [.5, ...bras(p), ...bras(p+Math.PI), ...jambe(p), ...jambe(p+Math.PI)];
}
const DEPART = [1.05, .15,.05, -.15,0, 1.4,-.3, -.3,-1.5]; // position de départ
// Kata d'échauffement de 2026
function kata(t) {
  const L = ['garde','poing','blocage','pied'], i = Math.floor(t / .7);
  return melange(POSES[L[i % 4]], POSES[L[(i+1) % 4]], Math.min(1, (t/.7 - i) * 2.5));
}
Object.assign(POSES, {
  arme:    [-.1, -.7,1.7, .9,2.3, .7,-.1, -.6,-.9],
  uppercut:[.2, 2.2,2.9, -.6,1.2, .6,.1, -.4,-.3],
  touche:  [-.7, -1.6,-2.2, 2.2,2.8, .8,.2, -.1,-.9]
});
// Duel : [durée, posture 2027, posture 2026, x 2027, x 2026, saut 2027, saut 2026, impact]
// Enchaînement inspiré de la vidéo : 2027 boxe en garde, 2026 attaque à coups de pied
Object.assign(POSES, {
  debout: [0, .2,.4, -.2,0, .25,.1, -.25,-.15],
  haute:  [-.1, 2,3, 1.2,2.7, .35,.1, -.35,-.3],
  boxe:   [.3, .8,2.6, .5,2.4, .65,.05, -.55,-.8],
  genou:  [-.25, 1.3,2.6, -.5,1, 1.6,-.3, -.1,-.05],
  cote:   [-.75, 1,2.4, -1,-.6, 1.85,1.85, -.15,.05],
  basse:  [-.35, .8,2.5, -.6,.6, 1.2,1.2, -.2,-.1],
  parade: [.1, 1.7,2, 1,2.5, .6,0, -.5,-.6],
  crochet:[.45, 1.4,2.2, -.3,1.9, .8,.1, -.6,-.8]
});
const DUEL = [
  // face à face, 2026 s'approche
  [.5,'debout','debout',725,850], [.4,'boxe','haute',728,820],
  // deux coups de pied de 2026
  [.22,'boxe','genou',735,806], [.12,'parade','cote',732,790,0,0,1], [.22,'parade','genou',734,792],
  [.12,'accroupi','basse',740,788,0,0,1], [.25,'accroupi','boxe',750,795],
  // échange de mains au corps à corps
  [.1,'poing','parade',756,798,0,0,1], [.16,'boxe','arme',754,796], [.1,'parade','poing',752,794,0,0,1],
  [.14,'arme','parade',756,798], [.1,'crochet','parade',762,800,0,0,1], [.18,'parade','arme',760,800],
  [.1,'blocage','crochet',758,798,0,0,1], [.2,'arme','boxe',760,802], [.1,'poing','blocage',770,806,0,0,1],
  [.22,'boxe','parade',772,812], [.1,'crochet','blocage',778,816,0,0,1], [.4,'boxe','boxe',765,822],
  // coup de pied haut de 2026, riposte de 2027
  [.25,'boxe','genou',762,822], [.12,'parade','cote',760,810,0,0,1], [.35,'parade','cote',758,808],
  [.25,'genou','boxe',755,808], [.12,'basse','parade',764,806,0,0,1], [.35,'boxe','boxe',752,812],
  // rafale de coups de pied de 2026
  [.18,'boxe','genou',750,808], [.1,'blocage','cote',748,796,0,0,1], [.2,'boxe','genou',744,796],
  [.1,'blocage','cote',740,788,0,0,1], [.2,'boxe','genou',736,788], [.1,'touche','cote',730,780,0,0,1],
  [.45,'touche','boxe',690,790],
  // coup final de 2027
  [.4,'accroupi','haute',700,795], [.35,'arme','boxe',740,810,100], [.14,'volant','touche',785,825,55,0,1],
  [.6,'volant','touche',800,838,45,20]
];
const D0 = 8, DF = D0 + DUEL.reduce((n, c) => n + c[0], 0);

function ligne(pts, c, w) {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
}
function disque(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function forme(pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.fill(); }
function texte(s, x, y, px, c, police = 'Lobster') {
  g.font = `${police === 'Nunito' ? '700 ' : ''}${px}px ${police}, cursive`;
  g.textAlign = 'center'; g.fillStyle = c; g.fillText(s, x, y);
}

function combattant(x, sol, pose, couleur, annee, dir, saut = 0, rot = 0, bandeau) {
  const [b, a1,f1, a2,f2, c1,t1, c2,t2] = pose;
  const pt = (o, a, l) => [o[0] + Math.sin(a)*l*dir, o[1] + Math.cos(a)*l];
  const h = [0,0], cou = [Math.sin(b)*27*dir, -Math.cos(b)*27];
  const k1 = pt(h,c1,18), p1 = pt(k1,t1,18), k2 = pt(h,c2,18), p2 = pt(k2,t2,18);
  const y = sol - saut - Math.max(p1[1], p2[1], 6);
  const tete = [cou[0]*1.4, cou[1]*1.4];
  g.save(); g.translate(x, y); g.rotate(rot); g.shadowColor = couleur; g.shadowBlur = 10;
  ligne([p2,k2,h,k1,p1], couleur, 5);
  ligne([h,cou], couleur, 6);
  for (const [a, f] of [[a1,f1],[a2,f2]]) {
    const coude = pt(cou,a,15), main = pt(coude,f,15);
    ligne([cou,coude,main], couleur, 4); disque(...main, 4, couleur);
  }
  disque(...tete, 11, couleur);
  // bandeau et ceinture
  ligne([[tete[0]-11,tete[1]-3],[tete[0]+11,tete[1]-3],[tete[0]-22*dir,tete[1]+Math.sin(performance.now()/90)*5]], bandeau, 3);
  ligne([[-6,-2],[6,-2],[-12*dir,10]], bandeau, 4);
  g.restore();
  texte(annee, x, y - 60, 22, couleur, 'Nunito');
}

function drapeau(x, y, annee, c, angle = 0) {
  g.save(); g.translate(x, y); g.rotate(angle);
  ligne([[0,0],[0,-130]], '#d9d4c7', 4);
  const v = Math.sin(performance.now()/250) * 5;
  g.fillStyle = c; g.beginPath(); g.moveTo(0,-130); g.quadraticCurveTo(35,-138+v,70,-126);
  g.lineTo(70,-88); g.quadraticCurveTo(35,-98+v,0,-90); g.fill();
  texte(annee, 35, -101, 22, '#14102a', 'Nunito'); g.restore();
}

function arbre(x, taille, c) {
  const y = Y(x) + 6, v = Math.sin(performance.now()/900 + x) * 2;
  ligne([[x,y],[x,y-taille*.35]], '#3b2a35', 7);
  for (let i = 0; i < 3; i++) {
    const bas = y - taille*(.25 + i*.22), l = taille*(.3 - i*.06);
    forme([[x-l,bas],[x+v,bas-taille*.38],[x+l,bas]], c);
  }
}

const etoiles = Array.from({length:140}, () => [Math.random(), Math.random()*.75, Math.random()*1.6+.4, Math.random()*6]);
const PIEGES = [170, 340, 450];

function image(now) {
  if (debut === null) debut = now;
  const t = (now - debut) / 1000, dt = Math.max(0, Math.min((now - dernier)/1000, .05));
  dernier = now;
  g.setTransform(D,0,0,D,0,0);
  const ciel = g.createLinearGradient(0,0,0,H);
  ciel.addColorStop(0,'#05061a'); ciel.addColorStop(1,'#2a1c4a');
  g.fillStyle = ciel; g.fillRect(0,0,W,H);
  for (const [a,b,r,p] of etoiles) { g.globalAlpha = .4+.5*Math.abs(Math.sin(now/900+p)); disque(a*W,b*H,r,'#fff'); }
  g.globalAlpha = 1;

  const hx = Math.max(40, Math.min(730, 40 + (t-1.5)*110));
  const s = Math.min(H/720, W/420), vue = W/s;
  const cible = t < D0 ? hx+60 : 780;
  const cam = vue >= 1000 ? (1000-vue)/2 : Math.max(0, Math.min(1000-vue, cible - vue/2));
  g.save(); g.translate(-cam*s, H-700*s); g.scale(s,s);
  // Caméra : zoom sur le combat et secousse à chaque impact
  const borne = (v) => Math.max(0, Math.min(1, v));
  const z = 1 + .7 * borne((t-D0+.6)/.6) * borne(DF+1-t);
  let T = D0, choc = 0;
  for (const c of DUEL) { T += c[0]; if (c[7] && t >= T && t < T+.25) choc = 1-(t-T)/.25; }
  g.translate(775 + Math.sin(t*90)*7*choc, 195 + Math.cos(t*70)*5*choc); g.scale(z,z); g.translate(-775,-195);
  disque(230,130,42,'#efe9d2'); disque(248,118,40,'#0c0c28');
  forme([[-900,900],[-200,450],[150,330],[380,500],[560,310],[1000,200],[1400,480],[1900,400],[1900,900]], '#17163a');
  forme([[-900,900], ...P, [1900,900]], '#0d0b1f');
  ligne(P, '#6b5fa8', 4);
  // Pièges
  for (let i = -2; i < 3; i++) { const x = 170+i*11; forme([[x-6,Y(x-6)],[x,Y(x)-24],[x+6,Y(x+6)]], '#ff5d73'); }
  const k = 1.5 + 300/110 - t;
  if (k > -2 && k < 2.2) { const bx = 340+k*100, by = Y(bx)-20; disque(bx,by,20,'#8d7f99'); ligne([[bx,by],[bx+Math.cos(bx/20)*18,by+Math.sin(bx/20)*18]],'#4c425a',4); }
  forme([[425,Y(425)],[450,540],[478,Y(478)]], '#000');
  // Forêt : arbres du fond
  for (let x = 495; x <= 690; x += 28) arbre(x, 100 + (x % 3)*18, '#123d3a');

  // 2026
  const chute = t - DF;
  drapeau(850, 230, '2026', '#8fb8ff', Math.max(0, Math.min(chute*1.6, 1.75)));
  // Duel
  let x1 = 730, x2 = 815, p1 = POSES.garde, p2 = kata(t), s1 = 0, s2 = 0;
  if (t >= D0 && t < DF) {
    let i = 0, T = D0;
    while (t >= T + DUEL[i][0]) T += DUEL[i++][0];
    const a = DUEL[i], av = DUEL[Math.max(0,i-1)], u = (t-T)/a[0];
    const e = a[0] <= .15 ? u*u : u*u*(3-2*u);
    const n = (j) => (av[j]||0) + ((a[j]||0)-(av[j]||0))*e;
    p1 = melange(POSES[av[1]], POSES[a[1]], e); p2 = melange(POSES[av[2]], POSES[a[2]], e);
    x1 = n(3); x2 = n(4); s1 = n(5); s2 = n(6);
    if (a[0] <= .15) { // traînée de vitesse
      g.globalAlpha = .25;
      const r = Math.max(0, e-.5);
      combattant(x1-8, 230, melange(POSES[av[1]], POSES[a[1]], r), '#ffd166', '', 1, s1, 0, '#fff');
      combattant(x2+8, 230, melange(POSES[av[2]], POSES[a[2]], r), '#8fb8ff', '', -1, s2, 0, '#ff5d73');
      g.globalAlpha = 1;
    }
  }
  if (chute < 0) combattant(x2, 230, p2, '#8fb8ff', '2026', -1, s2, 0, '#ff5d73');
  else if (chute < 2.5) combattant(835+chute*120, 230-220*chute+170*chute*chute, POSES.volant, '#8fb8ff', '2026', -1, 0, chute*6, '#ff5d73');

  // Éclat d'impact
  if (choc) {
    const cx = (x1+x2)/2, cy = 185 - Math.max(s1,s2)/2;
    disque(cx, cy, 10*choc, '#fff');
    for (let j = 0; j < 10; j++) {
      const an = j*.63, r = 12 + (1-choc)*30;
      ligne([[cx+Math.cos(an)*r, cy+Math.sin(an)*r], [cx+Math.cos(an)*(r+14*choc), cy+Math.sin(an)*(r+14*choc)]], '#fff3b0', 3);
    }
  }
  // 2027
  const gagne = t >= DF + 3;
  let saut = 0, rot = 0;
  for (const o of PIEGES) { const d = (hx-o)/48; if (Math.abs(d) < 1) { saut = Math.cos(d*Math.PI/2)*80; rot = (d+1)*Math.PI; } }
  if (t < D0) {
    const sprint = t > 1.5 && hx < 730, phase = t*15;
    p1 = t <= 1.5 ? DEPART : sprint ? courir(phase) : POSES.garde;
    if (sprint) {
      if (!saut) saut = 7*Math.abs(Math.cos(phase)); // phase de suspension
      for (let i = 0; i < 4; i++) { // lignes de vitesse
        const d = (t*260 + i*23) % 50, yy = Y(hx) - 15 - i*14 - saut;
        ligne([[hx-25-d, yy+d*.4], [hx-55-d, yy+18+d*.4]], 'rgba(255,240,200,.45)', 2);
      }
    }
  }
  if (t >= D0 && t < DF) saut = s1;
  if (chute >= 0) {
    x1 = 800;
    p1 = chute < 1.5 ? POSES.garde : gagne ? melange(POSES.victoire, POSES.pied, Math.max(0, Math.sin(t*2.5))) : POSES.victoire;
  }
  combattant(t < D0 ? hx : x1, Y(t < D0 ? hx : x1), p1, '#ffd166', '2027', 1, saut, rot, '#fff');
  if (chute >= 1.5) { const p = Math.min(1, (chute-1.5)/1.2); drapeau(835, 230-(1-p)*120, '2027', '#ffd166'); }
  // Forêt : arbres du premier plan
  g.globalAlpha = .7; for (const x of [515, 590, 668]) arbre(x, 80, '#1c5c4c'); g.globalAlpha = 1;
  g.restore();

  // Feux d'artifice
  if (gagne && Math.random() < dt*3.5) {
    const x = W*(.1+Math.random()*.8), y = H*(.12+Math.random()*.38), teinte = Math.random()*360;
    for (let i = 0; i < 70; i++) { const a = i/70*6.283, v = 40+Math.random()*130; feux.push({x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, vie:1.6, teinte}); }
  }
  feux = feux.filter(p => (p.vie -= dt) > 0);
  for (const p of feux) {
    p.vy += 60*dt; p.x += p.vx*dt; p.y += p.vy*dt; g.globalAlpha = Math.min(1, p.vie);
    ligne([[p.x,p.y],[p.x-p.vx*.06,p.y-p.vy*.06]], `hsl(${p.teinte} 100% 68%)`, 2.5);
  }
  g.globalAlpha = 1;
  if (gagne) {
    const grand = Math.min(W/8, 72);
    g.shadowColor = '#ffb703'; g.shadowBlur = 24; texte('Bonne année 2027 !', W/2, H*.2, grand, '#fff2cc'); g.shadowBlur = 0;
    texte('Santé, joie et réussite à tous', W/2, H*.2+grand*.8, Math.min(W/22,22), '#e8e2ff', 'Nunito');
  } else {
    texte(t < 2 ? '2026 s’entraîne au sommet…' : hx > 490 && t < D0 ? 'La traversée de la forêt' : t < D0 ? '2027 arrive, rien ne l’arrête !' : t < DF ? 'Le grand combat' : '2026 est vaincu !', W/2, 50, Math.min(W/15,34), '#fff2cc');
  }
  requestAnimationFrame(image);
}
requestAnimationFrame(image);

import { sound } from './audio.js';

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderPhotoFrame({
  src,
  stamp,
  caption,
  style = '',
  tilt = '0deg',
  frameStyle = 'cotton',
  tape = 'none',
  corners = false,
  clip = false,
  label = '',
  extraClass = ''
}) {
  const safeSrc = escapeHtml(src);
  const safeStamp = escapeHtml(stamp);
  const safeCaption = escapeHtml(caption);

  let accentMarkup = '';
  if (tape === 'top') {
    accentMarkup += `<img class="sb-tape-img sb-tape-top" src="./assets/scrapbook/tape_masking.png" alt="" aria-hidden="true" draggable="false" />`;
  } else if (tape === 'corners') {
    accentMarkup += `
      <img class="sb-tape-img sb-tape-tl" src="./assets/scrapbook/tape_masking.png" alt="" aria-hidden="true" draggable="false" />
      <img class="sb-tape-img sb-tape-tr" src="./assets/scrapbook/tape_masking.png" alt="" aria-hidden="true" draggable="false" />
    `;
  }

  if (corners) {
    accentMarkup += `
      <span class="sb-corner-mount tl" aria-hidden="true"></span>
      <span class="sb-corner-mount tr" aria-hidden="true"></span>
      <span class="sb-corner-mount bl" aria-hidden="true"></span>
      <span class="sb-corner-mount br" aria-hidden="true"></span>
    `;
  }

  if (clip) {
    accentMarkup += `<img class="sb-clip-img" src="./assets/scrapbook/prop_rusted_clip.png" alt="" aria-hidden="true" draggable="false" />`;
  }

  const labelMarkup = label
    ? `<figcaption class="sb-print-label">${escapeHtml(label)}</figcaption>`
    : '';

  return `
    <figure
      class="sb-photo-frame sb-frame-${frameStyle} ${extraClass}"
      style="${style} --sb-tilt: ${tilt};"
      role="button"
      tabindex="0"
      aria-label="Inspect photo: ${safeStamp}"
      data-photo-src="${safeSrc}"
      data-photo-stamp="${safeStamp}"
      data-photo-label="${escapeHtml(label)}"
      data-photo-caption="${safeCaption}"
    >
      ${accentMarkup}
      <div class="sb-photo-well">
        <img src="${safeSrc}" alt="${safeStamp}" loading="lazy" draggable="false" />
        <span class="sb-zoom-pill" aria-hidden="true">View</span>
      </div>
      ${labelMarkup}
    </figure>
  `;
}

function renderTornMat(matFile, { style = '', tilt = '0deg' } = {}) {
  return `<img class="sb-torn-mat" src="./assets/scrapbook/${escapeHtml(matFile)}" style="${style} --sb-tilt: ${tilt};" alt="" aria-hidden="true" draggable="false" />`;
}

function renderProp(propFile, { style = '', tilt = '0deg', zIndex = 2 } = {}) {
  return `<img class="sb-prop-img" src="./assets/scrapbook/${escapeHtml(propFile)}" style="${style} --sb-tilt: ${tilt}; z-index: ${zIndex};" alt="" aria-hidden="true" draggable="false" />`;
}

function renderEditorialNote(lines, { style = '', tilt = '0deg', tone = 'light' } = {}) {
  const paragraphs = lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('');
  return `<div class="sb-editorial-note sb-note-${tone}" style="${style} --sb-tilt: ${tilt};">${paragraphs}</div>`;
}

function renderPageComposition({ paperUrl, theme = 'light', headerLabel, pageNum, pageKey = pageNum, bodyHtml }) {
  const headerMarkup = headerLabel
    ? `<span class="sb-stamp">${escapeHtml(headerLabel)}</span>`
    : '<span></span>';
  return `
    <div class="sb-mixed-page sb-theme-${theme}" data-page-key="${escapeHtml(pageKey)}" data-page-num="${escapeHtml(pageNum)}" data-page-header="${escapeHtml(headerLabel)}" style="--sb-page-bg: url('${paperUrl}');">
      <div class="sb-page-edge-vignette" aria-hidden="true"></div>
      <div class="sb-page-top-meta">
        ${headerMarkup}
        <div class="sb-page-meta-right">
          <span class="sb-page-num">${escapeHtml(pageNum)}</span>
        </div>
      </div>
      <div class="sb-collage-canvas">
        ${bodyHtml}
      </div>
    </div>
  `;
}

const BOOK_STOPS = [
  {
    id: 'cover',
    kind: 'cover',
    tabGroup: 'cover',
    tabLabel: 'Cover',
    chapterId: null
  },
  {
    id: 'spread_early_1',
    kind: 'spread',
    tabGroup: 'early',
    tabLabel: 'Early Years',
    chapterId: null,
    chapterLabel: 'Early Years · First Chapter (1 / 4)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_weathered_coastal.jpg',
      theme: 'light',
      headerLabel: 'EARLY YEARS · BEGINNING',
      pageNum: '01',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 78%;',
          tilt: '-1.0deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/childhood/child_01_baptism.jpg',
          stamp: 'CHRISTENING DAY',
          caption: 'Wrapped in white lace, the earliest blessing at the altar.',
          frameStyle: 'heirloom',
          corners: true,
          tilt: '-1.9deg',
          style: 'left: 5%; top: 3%; width: 39%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/childhood/child_02_first_bday.jpg',
          stamp: 'FIRST BIRTHDAY',
          caption: 'A party hat, a cartoon birthday cake, and a giant blue balloon.',
          frameStyle: 'cotton',
          tape: 'top',
          label: 'DEC 12 · 1ST BDAY',
          tilt: '2.0deg',
          style: 'right: 5%; top: 44%; width: 54%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['First blessing, first birthday cake, and a giant blue balloon.'],
          { style: 'left: 6%; right: 60%; bottom: 4%; z-index: 7;', tilt: '-0.8deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: '2001 · HOME',
      pageNum: '02',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 11%; top: 2%; width: 78%; height: 72%;',
          tilt: '1.3deg'
        })}
        ${renderProp('prop_kraft_tag.png', {
          style: 'right: 4%; bottom: 13%; width: 16%;',
          tilt: '10deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/childhood/child_03_ama_2001.jpg',
          stamp: '2001 · IN AMA’S ARMS',
          caption: 'Tiny red sandals, a folded tissue, and Ama smiling beside the red wall clock.',
          frameStyle: 'heirloom',
          corners: true,
          label: '2001 · AMA',
          tilt: '1.4deg',
          style: 'left: 19%; top: 4%; width: 55%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Before any dreams or titles, carried first in Ama’s arms.'],
          { style: 'left: 8%; right: 20%; bottom: 2.5%; z-index: 7;', tilt: '0.7deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_early_2',
    kind: 'spread',
    tabGroup: 'early',
    tabLabel: 'Early Years',
    hiddenTab: true,
    chapterId: null,
    chapterLabel: 'Early Years · Little Steps (2 / 4)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_vintage_kraft_stripe.jpg',
      theme: 'light',
      headerLabel: 'CURIOUS TODDLER',
      pageNum: '03',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 68%;',
          tilt: '-1.1deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/childhood/child_04_wooden_shelf.jpg',
          stamp: 'WOODEN SHELF',
          caption: 'Sitting inside the wooden toy shelf with a thumb tucked in thought.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '-2.0deg',
          style: 'left: 6%; top: 4%; width: 41%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/childhood/child_05_blue_overalls.jpg',
          stamp: 'BAREFOOT DAYS',
          caption: 'Blue denim overalls and plastic toys spread across the floor.',
          frameStyle: 'bronze',
          clip: true,
          tilt: '2.1deg',
          style: 'right: 6%; top: 14%; width: 41%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Wooden shelves, plastic toys, and barefoot afternoons, already curious about everything within reach.'],
          { style: 'left: 8%; right: 8%; bottom: 3%; z-index: 7;', tilt: '-0.6deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_grunge_slate.jpg',
      theme: 'dark',
      headerLabel: 'DRESSED UP',
      pageNum: '04',
      bodyHtml: `
        ${renderTornMat('mat_torn_kraft.png', {
          style: 'left: 4%; top: 4%; width: 92%; height: 66%;',
          tilt: '1.2deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/childhood/child_06_wedding_aisle.jpg',
          stamp: 'RING BEARER',
          caption: 'Walking down the red carpet in an embroidered white barong.',
          frameStyle: 'bronze',
          clip: true,
          label: 'RED CARPET',
          tilt: '1.8deg',
          style: 'left: 6%; top: 5%; width: 41%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/childhood/child_07_cargo_jeans.jpg',
          stamp: 'SUNDAY PHOTO',
          caption: 'Oversized cargo jeans and a cream polo, looking off-camera just in time.',
          frameStyle: 'cotton',
          tape: 'corners',
          tilt: '-2.0deg',
          style: 'right: 6%; top: 14%; width: 41%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['White barong on the red carpet and oversized cargo jeans, still figuring out where to look for the camera.'],
          { style: 'left: 8%; right: 8%; bottom: 3%; z-index: 7;', tilt: '0.7deg', tone: 'dark' }
        )}
      `
    })
  },
  {
    id: 'spread_early_3',
    kind: 'spread',
    tabGroup: 'early',
    tabLabel: 'Early Years',
    hiddenTab: true,
    chapterId: null,
    chapterLabel: 'Early Years · Little Star 2003 (3 / 4)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'UN DAY & TOGA',
      pageNum: '05',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 4%; top: 4%; width: 92%; height: 78%;',
          tilt: '-1.0deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/childhood/child_08_mr_india.jpg',
          stamp: 'MR. INDIA · NAP TIME',
          caption: 'Sound asleep right in the middle of the UN Day program.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '-2.1deg',
          style: 'left: 6%; top: 3%; width: 54%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/childhood/child_09_toga_curl.jpg',
          stamp: 'NURSERY PORTRAIT',
          caption: 'That signature single curl on the forehead before going onstage.',
          frameStyle: 'bronze',
          clip: true,
          tilt: '2.0deg',
          style: 'right: 6%; top: 36%; width: 39%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Fast asleep as Mr. India, then straight-faced for graduation.'],
          { style: 'left: 6%; right: 48%; bottom: 4%; z-index: 7;', tilt: '-0.7deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_weathered_coastal.jpg',
      theme: 'light',
      headerLabel: 'MARCH 27, 2003',
      pageNum: '06',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 5%; top: 10%; width: 90%; height: 60%;',
          tilt: '1.1deg'
        })}
        ${renderProp('prop_wood_ruler.png', {
          style: 'left: 6%; bottom: 13%; width: 32%;',
          tilt: '-8deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/childhood/child_10_nursery_cert.jpg?v=2',
          stamp: 'MOST BEHAVE · MARCH 2003',
          caption: 'Most Behave ribbon & Nursery Certificate from Little Star Learning Center (2002–2003).',
          frameStyle: 'heirloom',
          corners: true,
          label: 'MOST BEHAVE · 2003',
          tilt: '-1.1deg',
          style: 'left: 9%; top: 12%; width: 80%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['The very first certificate, and the biggest grin.'],
          { style: 'left: 16%; right: 10%; bottom: 4%; z-index: 7;', tilt: '0.8deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_early_4',
    kind: 'spread',
    tabGroup: 'early',
    tabLabel: 'Early Years',
    hiddenTab: true,
    chapterId: null,
    chapterLabel: 'Early Years · School IDs (4 / 4)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'GRADE 2 · 2006–2007',
      pageNum: '07',
      pageKey: 'school_id_1',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 14%; top: 3%; width: 72%; height: 74%;',
          tilt: '-1.3deg'
        })}
        ${renderProp('prop_kraft_tag.png', {
          style: 'right: 5%; bottom: 13%; width: 15%;',
          tilt: '10deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/id_01_grade2.jpg',
          stamp: 'PETER ROSE ACADEMY',
          caption: 'Grade 2 school ID from Peter Rose Academy, S.Y. 2006–2007.',
          frameStyle: 'heirloom',
          corners: true,
          label: 'GRADE 2 · 2006',
          tilt: '-1.5deg',
          style: 'left: 26%; top: 4%; width: 44%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Grade 2 at Peter Rose Academy, still keeping the same quiet stare.'],
          { style: 'left: 10%; right: 20%; bottom: 2.5%; z-index: 7;', tilt: '-0.6deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_industrial_blueprint.jpg',
      theme: 'light',
      headerLabel: 'COLLEGE OF ENGINEERING',
      pageNum: '08',
      pageKey: 'school_id_2',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 14%; top: 3%; width: 72%; height: 74%;',
          tilt: '1.2deg'
        })}
        ${renderProp('prop_wood_ruler.png', {
          style: 'left: 5%; bottom: 13%; width: 32%;',
          tilt: '-8deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/id_02_college_coe.jpg?v=2',
          stamp: 'UPHSD · COLLEGE OF ENGINEERING',
          caption: 'Scratched College of Engineering student ID, with a taped-on blazer photo.',
          frameStyle: 'bronze',
          clip: true,
          label: 'UPHSD · COE',
          tilt: '1.6deg',
          style: 'left: 27%; top: 4%; width: 42%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Scratched laminate, taped-on photo, and years inside the College of Engineering.'],
          { style: 'left: 16%; right: 8%; bottom: 2.5%; z-index: 7;', tilt: '0.7deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_act1',
    kind: 'spread',
    tabGroup: 'past',
    tabLabel: 'Act I',
    chapterId: 'past',
    chapterLabel: 'Act I · First Love & The Court',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'ACT I · FIRST LOVE',
      pageNum: '09',
      pageKey: '07',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 3%; top: 2%; width: 92%; height: 74%;',
          tilt: '-1.3deg'
        })}
        ${renderProp('prop_kraft_tag.png', {
          style: 'left: 3%; bottom: 13%; width: 17%;',
          tilt: '-9deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_01a_jersey.jpg',
          stamp: 'SEÑA #18 · HARDWOOD',
          caption: 'Number 18 on the back, walking back onto the hardwood before tip-off.',
          frameStyle: 'bronze',
          clip: true,
          label: 'SEÑA #18',
          tilt: '-2.0deg',
          style: 'left: 7%; top: 4%; width: 40%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_01b_jumpshot.jpg',
          stamp: 'CONTESTED RISE',
          caption: 'Rising over a hand in your face, basketball was always the first love.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '2.3deg',
          style: 'right: 7%; top: 10%; width: 40%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Waiting beside friends at the arcade, and always drifting back to a half-court hoop at dusk.'],
          { style: 'left: 20%; right: 6%; bottom: 2.5%; z-index: 7;', tilt: '-0.7deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_grunge_slate.jpg',
      theme: 'dark',
      headerLabel: 'ALTAS · #18',
      pageNum: '10',
      pageKey: '08',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 4%; top: 3%; width: 91%; height: 74%;',
          tilt: '1.2deg'
        })}
        ${renderProp('prop_wood_ruler.png', {
          style: 'left: 2%; bottom: 11%; width: 34%;',
          tilt: '-6deg',
          zIndex: 3
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_01c_layup.jpg',
          stamp: 'HIGH GLASS',
          caption: 'Scoop layup through traffic, same instinct as the old arcade days.',
          frameStyle: 'cotton',
          tape: 'corners',
          tilt: '1.8deg',
          style: 'left: 7%; top: 5%; width: 40%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_01d_rimfinish.jpg',
          stamp: 'STILL IN THE GAME',
          caption: 'Still chasing the rim, even when the schedule gets tight and the knees complain.',
          frameStyle: 'bronze',
          clip: true,
          tilt: '-2.1deg',
          style: 'right: 7%; top: 10%; width: 40%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Still the first love, even when the knees complain.'],
          { style: 'left: 22%; right: 8%; bottom: 2.5%; z-index: 7;', tilt: '0.8deg', tone: 'dark' }
        )}
      `
    })
  },
  {
    id: 'spread_act2_mrsp',
    kind: 'spread',
    tabGroup: 'turning',
    tabLabel: 'Act II',
    chapterId: 'turning',
    chapterLabel: 'Act II · MRSP Quiz Show 2018 (1 / 4)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_industrial_blueprint.jpg',
      theme: 'light',
      headerLabel: 'NATIONAL MRSP QUIZ SHOW · 2018',
      pageNum: '11',
      pageKey: 'mrsp_2018_trophy',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 13%; top: 2%; width: 74%; height: 74%;',
          tilt: '-1.4deg'
        })}
        ${renderProp('prop_wood_ruler.png', {
          style: 'left: 4%; bottom: 13%; width: 32%;',
          tilt: '-8deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/mrsp_01_trophy_2018.jpg',
          stamp: 'NATIONAL MRSP INTERSCHOLASTIC QUIZ SHOW 2018',
          caption: '2nd National MRSP Interscholastic Quiz Show 2018, 1st Runner Up.',
          frameStyle: 'heirloom',
          corners: true,
          label: '1ST RUNNER UP · 2018',
          tilt: '-1.3deg',
          style: 'left: 22%; top: 4%; width: 52%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['National MRSP Interscholastic Quiz Show 2018, 1st Runner Up.'],
          { style: 'left: 16%; right: 8%; bottom: 2.5%; z-index: 7;', tilt: '-0.6deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_grunge_slate.jpg',
      theme: 'dark',
      headerLabel: 'MRSP · 1ST RUNNER UP',
      pageNum: '12',
      pageKey: 'mrsp_2018_medal',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 15%; top: 2%; width: 70%; height: 74%;',
          tilt: '1.3deg'
        })}
        ${renderProp('prop_kraft_tag.png', {
          style: 'right: 5%; bottom: 13%; width: 15%;',
          tilt: '10deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/mrsp_02_medal_2018.jpg',
          stamp: 'MRSP QUIZ BEE COMPETITION 2018',
          caption: 'MRSP Quiz Bee Competition 2018, 1st Runner Up medal.',
          frameStyle: 'bronze',
          clip: true,
          label: 'QUIZ BEE · 2018',
          tilt: '1.5deg',
          style: 'left: 25%; top: 4%; width: 46%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Mechatronics and Robotics Society of the Philippines, 1st Runner Up medal.'],
          { style: 'left: 8%; right: 20%; bottom: 2.5%; z-index: 7;', tilt: '0.7deg', tone: 'dark' }
        )}
      `
    })
  },
  {
    id: 'spread_act2',
    kind: 'spread',
    tabGroup: 'turning',
    tabLabel: 'Act II',
    hiddenTab: true,
    chapterId: 'turning',
    chapterLabel: 'Act II · Day Shift, Night Lamp (2 / 4)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_industrial_blueprint.jpg',
      theme: 'light',
      headerLabel: 'ACT II · NIGHT LAMP',
      pageNum: '13',
      pageKey: '09',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 11%; top: 2%; width: 78%; height: 72%;',
          tilt: '1.6deg'
        })}
        ${renderProp('prop_wood_ruler.png', {
          style: 'right: 1%; bottom: 13%; width: 34%;',
          tilt: '14deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/mem_02_prc_ids.jpg?v=2',
          stamp: 'QUIET MILESTONES',
          caption: 'Three small cards earned one late night at a time, no speeches needed.',
          frameStyle: 'bronze',
          clip: true,
          label: '3 LICENSES',
          tilt: '-1.5deg',
          style: 'left: 19%; top: 4%; width: 55%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Work by day, reviewers by night, three small cards earned one late night at a time.'],
          { style: 'left: 8%; right: 20%; bottom: 2.5%; z-index: 7;', tilt: '-0.8deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_vintage_kraft_stripe.jpg',
      theme: 'light',
      headerLabel: 'IN FRONT OF THE BOARD',
      pageNum: '14',
      pageKey: '10',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 14%; top: 2%; width: 72%; height: 74%;',
          tilt: '-1.8deg'
        })}
        ${renderProp('prop_vintage_key.png', {
          style: 'right: 5%; bottom: 16%; width: 13%;',
          tilt: '11deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/mem_03_teaching.jpg',
          stamp: 'IN FRONT OF THE BOARD',
          caption: 'From sitting in the back row to standing at the front, trying to pass on more than formulas.',
          frameStyle: 'cotton',
          tape: 'corners',
          tilt: '1.7deg',
          style: 'left: 25%; top: 4%; width: 44%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['From sitting in the back row to standing at the front, passing on more than formulas.'],
          { style: 'left: 10%; right: 10%; bottom: 2.5%; z-index: 7;', tilt: '0.7deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_act2_b',
    kind: 'spread',
    tabGroup: 'turning',
    tabLabel: 'Act II',
    hiddenTab: true,
    chapterId: 'turning',
    chapterLabel: 'Act II · Oath Taking & Adviser (3 / 4)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'OATH TAKING',
      pageNum: '15',
      pageKey: '11',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 74%;',
          tilt: '-1.2deg'
        })}
        ${renderProp('prop_vintage_key.png', {
          style: 'left: 5%; bottom: 13%; width: 12%;',
          tilt: '-12deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/oath_01_pledge.jpg',
          stamp: 'OATH TAKING',
          caption: 'Right hand raised in the ceremony hall, one quiet promise kept.',
          frameStyle: 'heirloom',
          corners: true,
          label: 'OATH TAKING',
          tilt: '-1.9deg',
          style: 'left: 6%; top: 4%; width: 41%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/oath_02_ceremony.jpg',
          stamp: 'CEREMONY HALL',
          caption: 'Medallions on the chest and peers beside you in the auditorium.',
          frameStyle: 'bronze',
          clip: true,
          tilt: '2.0deg',
          style: 'right: 6%; top: 14%; width: 41%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Hand raised, quiet promise, every late night finally standing in the hall.'],
          { style: 'left: 18%; right: 6%; bottom: 2.5%; z-index: 7;', tilt: '-0.7deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_industrial_blueprint.jpg',
      theme: 'light',
      headerLabel: 'PSME ADVISER',
      pageNum: '16',
      pageKey: '12',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 6%; top: 10%; width: 88%; height: 58%;',
          tilt: '1.2deg'
        })}
        ${renderProp('prop_wood_ruler.png', {
          style: 'left: 6%; bottom: 14%; width: 32%;',
          tilt: '-9deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/campus_01_adviser.jpg',
          stamp: 'PSME ADVISER',
          caption: 'In front of the red binders with fellow faculty, S.Y. 2023–2024.',
          frameStyle: 'cotton',
          tape: 'corners',
          label: 'PSME ADVISER',
          tilt: '-1.1deg',
          style: 'left: 11%; top: 14%; width: 78%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Behind the red binders and long afternoons, advising, teaching, and still learning.'],
          { style: 'left: 16%; right: 8%; bottom: 4%; z-index: 7;', tilt: '0.8deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_act2_c',
    kind: 'spread',
    tabGroup: 'turning',
    tabLabel: 'Act II',
    hiddenTab: true,
    chapterId: 'turning',
    chapterLabel: 'Act II · On Stage at Perpetual (4 / 4)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_grunge_slate.jpg',
      theme: 'dark',
      headerLabel: 'AT THE PODIUM',
      pageNum: '17',
      pageKey: '13',
      bodyHtml: `
        ${renderTornMat('mat_torn_kraft.png', {
          style: 'left: 5%; top: 3%; width: 90%; height: 76%;',
          tilt: '-1.3deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/stage_01_award.jpg',
          stamp: 'CALAMBA CAMPUS',
          caption: 'Back on stage at Perpetual Calamba holding a certificate beside a fellow officer.',
          frameStyle: 'bronze',
          clip: true,
          label: 'CALAMBA CAMPUS',
          tilt: '-2.0deg',
          style: 'left: 6%; top: 4%; width: 40%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/stage_02_quote.jpg',
          stamp: 'WOODIE FLOWERS QUOTE',
          caption: 'Speaking beside the slide: competition for the sake of bettering one another.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '1.9deg',
          style: 'right: 6%; top: 12%; width: 40%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Competition for the sake of bettering one another.'],
          { style: 'left: 8%; right: 8%; bottom: 2%; z-index: 7;', tilt: '-0.6deg', tone: 'dark' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_vintage_kraft_stripe.jpg',
      theme: 'light',
      headerLabel: 'BSME HALL',
      pageNum: '18',
      pageKey: '14',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 5%; top: 3%; width: 90%; height: 76%;',
          tilt: '1.2deg'
        })}
        ${renderProp('prop_kraft_tag.png', {
          style: 'right: 4%; bottom: 13%; width: 15%;',
          tilt: '10deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/stage_03_podium.jpg',
          stamp: 'BSME PODIUM',
          caption: 'At the wooden podium introducing Mechanical Engineering to a full hall.',
          frameStyle: 'cotton',
          tape: 'corners',
          tilt: '1.8deg',
          style: 'left: 6%; top: 4%; width: 40%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/stage_04_hall.jpg',
          stamp: 'IN FRONT OF THE CROWD',
          caption: 'Gesturing across the slide from behind the mic.',
          frameStyle: 'bronze',
          clip: true,
          tilt: '-1.9deg',
          style: 'right: 6%; top: 12%; width: 40%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Stepping up to the mic, sharing the craft with the next batch.'],
          { style: 'left: 8%; right: 20%; bottom: 2%; z-index: 7;', tilt: '0.7deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_act3_a',
    kind: 'spread',
    tabGroup: 'present',
    tabLabel: 'Act III',
    chapterId: 'present',
    chapterLabel: 'Act III · Open Roads & Props (1 / 6)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_grunge_slate.jpg',
      theme: 'dark',
      headerLabel: 'ACT III · OPEN ROAD',
      pageNum: '19',
      pageKey: '15',
      bodyHtml: `
        ${renderTornMat('mat_torn_kraft.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 76%;',
          tilt: '1.3deg'
        })}
        ${renderProp('prop_kraft_tag.png', {
          style: 'left: 4%; bottom: 13%; width: 15%;',
          tilt: '-9deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/mem_04_benguet_aerox.jpg',
          stamp: 'BENGUET · OPEN ROAD',
          caption: 'Long climbs, cold air, and clearing your head on two wheels.',
          frameStyle: 'bronze',
          tape: 'top',
          label: 'BENGUET',
          tilt: '-1.9deg',
          style: 'left: 6%; top: 4%; width: 39%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/ride_01_mayon_aerox.jpg',
          stamp: 'MAYON · TWO WHEELS',
          caption: 'Same Aerox, another horizon, riding out with Mayon rising behind.',
          frameStyle: 'cotton',
          clip: true,
          label: 'MAYON',
          tilt: '1.9deg',
          style: 'right: 6%; top: 12%; width: 39%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Long climbs in Benguet, dusk roads in Bicol, clearing your head on two wheels.'],
          { style: 'left: 20%; right: 6%; bottom: 2.5%; z-index: 7;', tilt: '-0.7deg', tone: 'dark' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'CURIOUS HANDS',
      pageNum: '20',
      pageKey: '16',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 76%;',
          tilt: '-1.2deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/mem_05_lightsaber.jpg',
          stamp: 'NEVER TOO SERIOUS',
          caption: 'Still the same curious kid, just with better props now.',
          frameStyle: 'cotton',
          clip: true,
          label: 'LIGHTSABER',
          tilt: '-1.8deg',
          style: 'left: 6%; top: 4%; width: 39%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/fun_04_gryffindor.jpg',
          stamp: 'GRYFFINDOR',
          caption: 'Round spectacles, scarlet-gold scarf, and Gryffindor robes just for fun.',
          frameStyle: 'heirloom',
          corners: true,
          label: 'GRYFFINDOR',
          tilt: '2.0deg',
          style: 'right: 6%; top: 12%; width: 39%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Lightsabers and wizard robes, still the same curious kid, just with better props now.'],
          { style: 'left: 8%; right: 8%; bottom: 2.5%; z-index: 7;', tilt: '0.7deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_act3_b',
    kind: 'spread',
    tabGroup: 'present',
    tabLabel: 'Act III',
    hiddenTab: true,
    chapterId: 'present',
    chapterLabel: 'Act III · Birthday Tables (2 / 6)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_vintage_kraft_stripe.jpg',
      theme: 'light',
      headerLabel: 'FACULTY ROOM',
      pageNum: '21',
      pageKey: '17',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 4%; top: 4%; width: 92%; height: 80%;',
          tilt: '-1.0deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/mem_06_faculty_bday.jpg',
          stamp: 'FACULTY ROOM',
          caption: 'Co-workers who turn an ordinary workday into a birthday table.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '-2.0deg',
          style: 'left: 6%; top: 3%; width: 55%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/mem_07_sir_ginn_cake.jpg',
          stamp: 'SIR GINN',
          caption: 'One chocolate cake and a room full of noise you never get tired of.',
          frameStyle: 'bronze',
          clip: true,
          label: 'SIR GINN',
          tilt: '2.2deg',
          style: 'right: 6%; top: 36%; width: 39%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Co-workers who turn an ordinary workday into a birthday table.'],
          { style: 'left: 6%; right: 48%; bottom: 4%; z-index: 7;', tilt: '-0.8deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'ME CLASSROOM',
      pageNum: '22',
      pageKey: '18',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 6%; top: 10%; width: 88%; height: 60%;',
          tilt: '1.4deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/mem_08_me_class_bday.jpg',
          stamp: 'ME CLASSROOM',
          caption: 'Hard to call it work when your students show up like this.',
          frameStyle: 'cotton',
          tape: 'corners',
          tilt: '-1.2deg',
          style: 'left: 10%; top: 14%; width: 78%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Hard to call it work when your students show up like this.'],
          { style: 'left: 12%; right: 12%; bottom: 8%; z-index: 7;', tilt: '0.8deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_act3_c',
    kind: 'spread',
    tabGroup: 'present',
    tabLabel: 'Act III',
    hiddenTab: true,
    chapterId: 'present',
    chapterLabel: 'Act III · Campus Dusk & Photobooth (3 / 6)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'CAMPUS DUSK',
      pageNum: '23',
      pageKey: '19',
      bodyHtml: `
        ${renderTornMat('mat_torn_kraft.png', {
          style: 'left: 6%; top: 20%; width: 88%; height: 52%;',
          tilt: '-1.5deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_09a_lawn_guitar.jpg',
          stamp: 'CAMPUS LAWN · DUSK',
          caption: 'Late afternoons, acoustic guitars on the lawn, and sunset conversations.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '-1.9deg',
          style: 'left: 8%; top: 2%; width: 50%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_09b_stage_group.jpg',
          stamp: 'AFTER CLASS',
          caption: 'Good company under the covered court after dismissal.',
          frameStyle: 'bronze',
          clip: true,
          tilt: '1.7deg',
          style: 'right: 8%; top: 43.5%; width: 50%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Late afternoons, guitars on the lawn, and good company after class.'],
          { style: 'left: 8%; right: 12%; bottom: 2%; z-index: 7;', tilt: '-0.6deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_grunge_slate.jpg',
      theme: 'dark',
      headerLabel: 'THREE FRAMES',
      pageNum: '24',
      pageKey: '20',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 14%; top: 2%; width: 72%; height: 84%;',
          tilt: '1.0deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_10a_booth1.jpg',
          stamp: 'PHOTOBOOTH · I',
          caption: 'First pose before the props got completely out of hand.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '-2.1deg',
          style: 'left: 8%; top: 2%; width: 50%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_10b_booth2.jpg',
          stamp: 'PHOTOBOOTH · II',
          caption: 'Nobody trying to look serious for the shutter.',
          frameStyle: 'mat',
          clip: true,
          tilt: '2.0deg',
          style: 'right: 8%; top: 29.5%; width: 50%; z-index: 5;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_10c_booth3.jpg',
          stamp: 'PHOTOBOOTH · III',
          caption: 'Proof that the best nights are the unfiltered ones.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '-1.4deg',
          style: 'left: 10%; top: 57%; width: 50%; z-index: 6;'
        })}

        ${renderEditorialNote(
          ['Proof that the best nights are the ones nobody tries to look cool in.'],
          { style: 'left: 12%; right: 8%; bottom: 1.5%; z-index: 7;', tilt: '0.7deg', tone: 'dark' }
        )}
      `
    })
  },
  {
    id: 'spread_act3_d',
    kind: 'spread',
    tabGroup: 'present',
    tabLabel: 'Act III',
    hiddenTab: true,
    chapterId: 'present',
    chapterLabel: 'Act III · Org, Ride & COE Family (4 / 6)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_industrial_blueprint.jpg',
      theme: 'light',
      headerLabel: 'ORG & RIDGE RIDE',
      pageNum: '25',
      pageKey: '21',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 8%; top: 6%; width: 84%; height: 74%;',
          tilt: '-1.2deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_11a_night_org.jpg',
          stamp: 'ME ORG NIGHT',
          caption: 'Night org photos after long days in the engineering halls.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '-1.8deg',
          style: 'left: 8%; top: 5%; width: 65%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_11b_mountain_ride.jpg?v=2',
          stamp: 'OVERLOOK RIDE',
          caption: 'Six helmets, mountain air, and clearing heads on the ridge.',
          frameStyle: 'bronze',
          clip: true,
          tilt: '2.0deg',
          style: 'right: 8%; top: 44%; width: 65%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Night org photos and six helmets overlooking the mountains.'],
          { style: 'left: 8%; right: 12%; bottom: 2.5%; z-index: 7;', tilt: '-0.6deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_vintage_kraft_stripe.jpg',
      theme: 'light',
      headerLabel: 'COLLEGE OF ENGINEERING',
      pageNum: '26',
      pageKey: '22',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 5%; top: 14%; width: 90%; height: 52%;',
          tilt: '1.3deg'
        })}
        ${renderProp('prop_wood_ruler.png', {
          style: 'left: 6%; bottom: 16%; width: 32%;',
          tilt: '-9deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_11c_coe_group.jpg',
          stamp: 'COLLEGE OF ENGINEERING',
          caption: 'All of us in front of the building that shaped our days.',
          frameStyle: 'bronze',
          tape: 'corners',
          label: 'COE FAMILY',
          tilt: '-1.0deg',
          style: 'left: 7%; top: 18%; width: 84%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['College of Engineering, every face that shared the same halls.'],
          { style: 'left: 16%; right: 8%; bottom: 5%; z-index: 7;', tilt: '0.8deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_act3_e',
    kind: 'spread',
    tabGroup: 'present',
    tabLabel: 'Act III',
    hiddenTab: true,
    chapterId: 'present',
    chapterLabel: 'Act III · Galas, Pizza & Late Nights (5 / 6)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_grunge_slate.jpg',
      theme: 'dark',
      headerLabel: 'MASS INDUCTION',
      pageNum: '27',
      pageKey: '23',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 76%;',
          tilt: '-1.1deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/crew_01_induction.jpg',
          stamp: '2024 INDUCTION',
          caption: 'Red carpet, black suits, and the 2024 Mass Induction throne.',
          frameStyle: 'bronze',
          clip: true,
          label: '2024 INDUCTION',
          tilt: '-2.0deg',
          style: 'left: 7%; top: 4%; width: 38%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/crew_02_gala_trio.jpg',
          stamp: 'GALA NIGHT',
          caption: 'Suited up with the brothers under the auditorium lights.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '1.8deg',
          style: 'right: 6%; top: 14%; width: 42%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Black suits, red carpet, and the crew that makes campus nights unforgettable.'],
          { style: 'left: 8%; right: 8%; bottom: 2%; z-index: 7;', tilt: '-0.6deg', tone: 'dark' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'PIZZA & NIGHT SWIM',
      pageNum: '28',
      pageKey: '24',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 5%; top: 3%; width: 90%; height: 78%;',
          tilt: '1.1deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/crew_03_landers_pizza.jpg',
          stamp: 'PIZZA NIGHT',
          caption: 'Pizza boxes and cold soda filling the whole corner booth at Landers.',
          frameStyle: 'cotton',
          tape: 'top',
          label: 'PIZZA NIGHT',
          tilt: '-1.6deg',
          style: 'left: 6%; top: 2%; width: 54%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/crew_04_pool_crew.jpg',
          stamp: 'POOL CREW',
          caption: 'Late-night swim session with the whole barkada.',
          frameStyle: 'bronze',
          clip: true,
          tilt: '1.9deg',
          style: 'right: 6%; top: 39%; width: 54%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Pizza tables, midnight pool runs, and rooms full of laughter.'],
          { style: 'left: 8%; right: 8%; bottom: 2.5%; z-index: 7;', tilt: '0.7deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_act3_f',
    kind: 'spread',
    tabGroup: 'present',
    tabLabel: 'Act III',
    hiddenTab: true,
    chapterId: 'present',
    chapterLabel: 'Act III · Concert Lights & Night Court (6 / 6)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_grunge_slate.jpg',
      theme: 'dark',
      headerLabel: 'CONCERT LIGHTS',
      pageNum: '29',
      pageKey: '25',
      bodyHtml: `
        ${renderTornMat('mat_torn_kraft.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 75%;',
          tilt: '-1.3deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/fun_01_wishdate.jpg',
          stamp: 'STAGE LIGHTS',
          caption: 'Standing under the blue concert beams at WishDate Endless.',
          frameStyle: 'bronze',
          clip: true,
          label: 'STAGE LIGHTS',
          tilt: '-1.9deg',
          style: 'left: 6%; top: 4%; width: 41%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/fun_02_aurora.jpg',
          stamp: 'AURORA NIGHT',
          caption: 'Neon lights and live music under the open Aurora festival sky.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '1.8deg',
          style: 'right: 6%; top: 14%; width: 40%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Loud stages, neon lights, and taking a breather from the weekday grind.'],
          { style: 'left: 8%; right: 8%; bottom: 2%; z-index: 7;', tilt: '-0.6deg', tone: 'dark' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_vintage_kraft_stripe.jpg',
      theme: 'light',
      headerLabel: 'NIGHT COURT CREW',
      pageNum: '30',
      pageKey: '26',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 14%; top: 3%; width: 72%; height: 74%;',
          tilt: '1.2deg'
        })}
        ${renderProp('prop_kraft_tag.png', {
          style: 'right: 5%; bottom: 13%; width: 15%;',
          tilt: '10deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/fun_03_court_crew.jpg',
          stamp: 'NIGHT COURT CREW',
          caption: 'Throwback jerseys and night runs beside the outdoor court.',
          frameStyle: 'cotton',
          tape: 'corners',
          label: 'NIGHT RUNS',
          tilt: '1.3deg',
          style: 'left: 25%; top: 4%; width: 45%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Throwback jerseys and night runs beside the outdoor court.'],
          { style: 'left: 10%; right: 10%; bottom: 3%; z-index: 7;', tilt: '-0.6deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_adv_1',
    kind: 'spread',
    tabGroup: 'adventures',
    tabLabel: 'Adventures',
    chapterId: 'adventures',
    chapterLabel: 'Adventures · Baguio Highlands (1 / 3)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_weathered_coastal.jpg',
      theme: 'light',
      headerLabel: 'MINES VIEW · BAGUIO',
      pageNum: '31',
      pageKey: '27',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 76%;',
          tilt: '-1.2deg'
        })}
        ${renderProp('prop_kraft_tag.png', {
          style: 'left: 4%; bottom: 13%; width: 15%;',
          tilt: '-9deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_01_baguio_horse.jpg',
          stamp: 'MINES VIEW · BAGUIO',
          caption: 'Sitting atop Whisky under the pine trees at Mines View.',
          frameStyle: 'heirloom',
          corners: true,
          label: 'MINES VIEW',
          tilt: '-1.8deg',
          style: 'left: 6%; top: 4%; width: 39%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_02_baguio_bell.jpg',
          stamp: 'SEA OF CLOUDS',
          caption: 'Golden light rising behind the brass bell above Baguio.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '1.9deg',
          style: 'right: 6%; top: 12%; width: 39%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Cold pine air, Whisky at Mines View, and ringing the bell above a sea of clouds.'],
          { style: 'left: 20%; right: 6%; bottom: 2.5%; z-index: 7;', tilt: '-0.6deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'BAMBOO & STONE',
      pageNum: '32',
      pageKey: '28',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 74%;',
          tilt: '1.1deg'
        })}
        ${renderProp('prop_wood_ruler.png', {
          style: 'left: 4%; bottom: 13%; width: 32%;',
          tilt: '-7deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_03_bamboo.jpg',
          stamp: 'BAMBOO TRAIL',
          caption: 'Walking quietly through a tall bamboo grove in the hills.',
          frameStyle: 'cotton',
          tape: 'corners',
          tilt: '1.7deg',
          style: 'left: 6%; top: 4%; width: 41%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_04_castle.jpg',
          stamp: 'HIGHLANDS KEEP',
          caption: 'Stopping by the stone battlements high in the cool breeze.',
          frameStyle: 'bronze',
          clip: true,
          label: 'HIGHLANDS',
          tilt: '-1.9deg',
          style: 'right: 6%; top: 14%; width: 41%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Quiet bamboo trails and hilltop stone walls up north.'],
          { style: 'left: 22%; right: 6%; bottom: 2.5%; z-index: 7;', tilt: '0.7deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_adv_2',
    kind: 'spread',
    tabGroup: 'adventures',
    tabLabel: 'Adventures',
    hiddenTab: true,
    chapterId: 'adventures',
    chapterLabel: 'Adventures · Mayon Volcano Trail (2 / 3)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_grunge_slate.jpg',
      theme: 'dark',
      headerLabel: 'MAYON ATV TRAIL',
      pageNum: '33',
      pageKey: '29',
      bodyHtml: `
        ${renderTornMat('mat_torn_kraft.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 74%;',
          tilt: '-1.2deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_05_mayon_ride.jpg',
          stamp: 'LAVA TRAIL',
          caption: 'Both hands on the ATV bars with Mayon’s crater rising in the clouds.',
          frameStyle: 'bronze',
          clip: true,
          tilt: '-1.8deg',
          style: 'left: 6%; top: 4%; width: 41%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_06_mayon_arms.jpg',
          stamp: 'MAYON TRAIL',
          caption: 'Arms wide open in front of the perfect cone.',
          frameStyle: 'heirloom',
          corners: true,
          label: 'MAYON TRAIL',
          tilt: '1.9deg',
          style: 'right: 6%; top: 14%; width: 41%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Lava trail dust, blue skies, and standing wide open in front of Mayon.'],
          { style: 'left: 8%; right: 8%; bottom: 2%; z-index: 7;', tilt: '-0.6deg', tone: 'dark' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'BICOL HORIZON',
      pageNum: '34',
      pageKey: '30',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 4%; top: 6%; width: 92%; height: 66%;',
          tilt: '-0.9deg'
        })}
        ${renderProp('prop_vintage_key.png', {
          style: 'right: 5%; bottom: 13%; width: 12%;',
          tilt: '10deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_07_mayon_peace.jpg',
          stamp: 'CLEAR PEAK',
          caption: 'Peace sign on the ATV with not a single cloud hiding the summit.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '-2.0deg',
          style: 'left: 4%; top: 7%; width: 29.5%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_08_mayon_profile.jpg',
          stamp: 'SIDE PROFILE',
          caption: 'Looking out toward the ridge after carving up the lava trail.',
          frameStyle: 'bronze',
          clip: true,
          tilt: '1.5deg',
          style: 'left: 35.2%; top: 16%; width: 29.5%; z-index: 6;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_09_mayon_dusk.jpg',
          stamp: 'DUSK SILHOUETTE',
          caption: 'One last quiet look at Mayon from the balcony before dusk.',
          frameStyle: 'heirloom',
          corners: true,
          tilt: '-1.3deg',
          style: 'right: 4%; top: 7%; width: 29.5%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Every angle of the cone, from morning ATV dirt to a quiet dusk view.'],
          { style: 'left: 8%; right: 20%; bottom: 3%; z-index: 7;', tilt: '0.6deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_adv_3',
    kind: 'spread',
    tabGroup: 'adventures',
    tabLabel: 'Adventures',
    hiddenTab: true,
    chapterId: 'adventures',
    chapterLabel: 'Adventures · Waterfalls, Coast & Rides (3 / 3)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_weathered_coastal.jpg',
      theme: 'light',
      headerLabel: 'WATER & COAST',
      pageNum: '35',
      pageKey: '31',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 76%;',
          tilt: '-1.1deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_10_waterfall.jpg',
          stamp: 'COLD FALLS',
          caption: 'Still water beneath a roaring curtain of falls in the forest.',
          frameStyle: 'cotton',
          tape: 'top',
          label: 'COLD FALLS',
          tilt: '-1.8deg',
          style: 'left: 6%; top: 4%; width: 39%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_11_cliff_view.jpg',
          stamp: 'COASTAL RIDGE',
          caption: 'Resting against a mossy boulder above wide blue water.',
          frameStyle: 'heirloom',
          corners: true,
          tilt: '1.9deg',
          style: 'right: 6%; top: 12%; width: 39%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Cold falls, salt wind, and stopping long enough to take in the view.'],
          { style: 'left: 8%; right: 8%; bottom: 2.5%; z-index: 7;', tilt: '-0.6deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_grunge_slate.jpg',
      theme: 'dark',
      headerLabel: 'SEAWALL & NIGHT SWIM',
      pageNum: '36',
      pageKey: '32',
      bodyHtml: `
        ${renderTornMat('mat_torn_kraft.png', {
          style: 'left: 4%; top: 3%; width: 92%; height: 76%;',
          tilt: '1.2deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_12_bridge_riders.jpg',
          stamp: 'OPEN WATER',
          caption: 'Helmets on at the seawall, blue sky, calm cove, and two wheels parked nearby.',
          frameStyle: 'bronze',
          clip: true,
          label: 'OPEN WATER',
          tilt: '-1.7deg',
          style: 'left: 6%; top: 4%; width: 39%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/adv_13_night_pool.jpg',
          stamp: 'QUIET NIGHT SWIM',
          caption: 'Catching your breath in the lit pool after a long week.',
          frameStyle: 'cotton',
          tape: 'top',
          tilt: '1.8deg',
          style: 'right: 6%; top: 14%; width: 41%; z-index: 5;'
        })}
      `
    })
  },
  {
    id: 'spread_finale',
    kind: 'spread',
    tabGroup: 'finale',
    tabLabel: 'Epilogue',
    chapterId: 'finale',
    chapterLabel: 'Epilogue · Family & Gratitude (1 / 2)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_weathered_coastal.jpg',
      theme: 'light',
      headerLabel: 'PARA KAY AMA',
      pageNum: '37',
      pageKey: '33',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 4%; top: 6%; width: 92%; height: 60%;',
          tilt: '-0.8deg'
        })}
        ${renderProp('prop_kraft_tag.png', {
          style: 'right: 5%; bottom: 11%; width: 15%;',
          tilt: '8deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_12a_grad_ama.jpg',
          stamp: 'CLASS OF 2022 · AMA',
          caption: 'Standing beside you in the maroon toga, every sacrifice paid off.',
          frameStyle: 'heirloom',
          corners: true,
          tilt: '-2.0deg',
          style: 'left: 4%; top: 7%; width: 29.5%; z-index: 4;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_12b_shoes_ama.jpg',
          stamp: 'NEW SHOES · SMILING',
          caption: 'Small gifts back to the man who carried everything quietly first.',
          frameStyle: 'cotton',
          clip: true,
          tilt: '1.6deg',
          style: 'left: 35.2%; top: 15%; width: 29.5%; z-index: 6;'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/slices/mem_12c_dinner_ama.jpg',
          stamp: 'DINNER TOGETHER',
          caption: 'Simple meals, mango shakes, and watching you smile now.',
          frameStyle: 'heirloom',
          tape: 'top',
          tilt: '-1.4deg',
          style: 'right: 4%; top: 6%; width: 29.5%; z-index: 5;'
        })}

        ${renderEditorialNote(
          [
            'From holding it together back then to watching you smile now,',
            'Happy Father’s Day sa toyoin kong ama. Salamat sa lahat.'
          ],
          { style: 'left: 6%; right: 22%; bottom: 4%; z-index: 7;', tilt: '-0.7deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_weathered_coastal.jpg',
      theme: 'light',
      headerLabel: 'FAMILY · RECOGNITION DAY',
      pageNum: '38',
      pageKey: '34',
      bodyHtml: `
        ${renderTornMat('mat_torn_parchment.png', {
          style: 'left: 5%; top: 10%; width: 90%; height: 60%;',
          tilt: '1.1deg'
        })}
        ${renderProp('prop_wood_ruler.png', {
          style: 'left: 6%; bottom: 13%; width: 32%;',
          tilt: '-8deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/fam_01_recognition.jpg',
          stamp: 'RECOGNITION DAY',
          caption: 'Ama, Mama, and family smiling inside the sunflower arch on Recognition Day.',
          frameStyle: 'heirloom',
          corners: true,
          label: 'RECOGNITION DAY',
          tilt: '-1.0deg',
          style: 'left: 10%; top: 12%; width: 80%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Ama, Mama, and family under the sunflowers, every milestone means more when shared.'],
          { style: 'left: 16%; right: 8%; bottom: 4%; z-index: 7;', tilt: '0.7deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_finale_2',
    kind: 'spread',
    tabGroup: 'finale',
    tabLabel: 'Epilogue',
    hiddenTab: true,
    chapterId: 'finale',
    chapterLabel: 'Epilogue · Still Grateful (2 / 2)',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_vintage_kraft_stripe.jpg',
      theme: 'light',
      headerLabel: 'FILL THE HOUR',
      pageNum: '39',
      pageKey: '35',
      bodyHtml: `
        ${renderTornMat('mat_torn_slate.png', {
          style: 'left: 16%; top: 3%; width: 68%; height: 73%;',
          tilt: '-1.4deg'
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/album/fin_01_happiness.jpg',
          stamp: 'QUIET HOUR',
          caption: 'Sitting beneath the mural: to fill the hour that is happiness.',
          frameStyle: 'cotton',
          tape: 'corners',
          label: 'QUIET HOUR',
          tilt: '-1.6deg',
          style: 'left: 24%; top: 4%; width: 46%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['To fill the hour that is happiness.'],
          { style: 'left: 12%; right: 12%; bottom: 3%; z-index: 7;', tilt: '0.7deg', tone: 'light' }
        )}
      `
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: 'STILL GRATEFUL',
      pageNum: '40',
      pageKey: '36',
      bodyHtml: `
        ${renderTornMat('mat_torn_kraft.png', {
          style: 'left: 16%; top: 4%; width: 68%; height: 68%;',
          tilt: '-1.5deg'
        })}
        ${renderProp('prop_vintage_key.png', {
          style: 'left: 7%; bottom: 16%; width: 12%;',
          tilt: '-12deg',
          zIndex: 6
        })}

        ${renderPhotoFrame({
          src: './assets/personal/memories/mem_13_ocean_sunset.jpg',
          stamp: 'STILL GRATEFUL',
          caption: 'Still curious. Still grateful. Ready for whatever the next year brings.',
          frameStyle: 'heirloom',
          corners: true,
          clip: true,
          label: 'ANOTHER YEAR',
          tilt: '1.2deg',
          style: 'left: 25%; top: 4%; width: 44%; z-index: 5;'
        })}

        ${renderEditorialNote(
          ['Still curious. Still grateful. Ready for whatever the next year brings.'],
          { style: 'left: 14%; right: 10%; bottom: 2.5%; z-index: 7;', tilt: '-0.6deg', tone: 'light' }
        )}
      `
    })
  },
  {
    id: 'spread_blank_future',
    kind: 'spread',
    tabGroup: 'next',
    tabLabel: 'Next',
    chapterId: null,
    chapterLabel: 'Pages Ahead',
    leftHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_parchment_ledger.jpg',
      theme: 'light',
      headerLabel: '',
      pageNum: '41',
      pageKey: 'blank_41',
      bodyHtml: ''
    }),
    rightHtml: renderPageComposition({
      paperUrl: './assets/scrapbook/bg_weathered_coastal.jpg',
      theme: 'light',
      headerLabel: '',
      pageNum: '42',
      pageKey: 'blank_42',
      bodyHtml: ''
    })
  }
];

function isPreviewQueryEnabled() {
  try {
    return new URLSearchParams(window.location.search).get('preview') === '1';
  } catch {
    return false;
  }
}

function normalizePhotoKey(src) {
  return String(src || '').split('?')[0].trim();
}

function sanitizeOverrides(raw) {
  const clean = { photos: {}, pages: {} };
  if (!raw || typeof raw !== 'object') return clean;
  if (raw.photos && typeof raw.photos === 'object') {
    for (const [k, v] of Object.entries(raw.photos)) {
      const key = normalizePhotoKey(k);
      if (!key || !v || typeof v !== 'object') continue;
      const item = {};
      if (typeof v.stamp === 'string') item.stamp = v.stamp;
      if (typeof v.label === 'string') item.label = v.label;
      if (typeof v.caption === 'string') item.caption = v.caption;
      if (Object.keys(item).length > 0) clean.photos[key] = item;
    }
  }
  if (raw.pages && typeof raw.pages === 'object') {
    for (const [k, v] of Object.entries(raw.pages)) {
      const key = String(k || '').trim();
      if (!key || !v || typeof v !== 'object') continue;
      const item = {};
      if (typeof v.headerLabel === 'string') item.headerLabel = v.headerLabel;
      if (Array.isArray(v.lines)) {
        item.lines = v.lines.filter((l) => typeof l === 'string');
      }
      if (Object.keys(item).length > 0) clean.pages[key] = item;
    }
  }
  return clean;
}

export class ScrapbookManager {
  constructor({ layerEl, onPauseControls, onPauseMainRender }) {
    this.layerEl = layerEl;
    this.onPauseControls = onPauseControls;
    this.onPauseMainRender = onPauseMainRender;
    this._open = false;
    this._cleanup = null;
  }

  isOpen() {
    return this._open;
  }

  close() {
    this._cleanup?.();
    this._cleanup = null;
    this._open = false;
    if (this.layerEl) {
      this.layerEl.classList.remove('active', 'sb-closing');
      this.layerEl.classList.add('hidden');
      this.layerEl.innerHTML = '';
    }
    this.onPauseMainRender?.(false);
    this.onPauseControls?.();
  }

  open({ completed = new Set(), customNote = '', initialChapterId = null, previewAll = false, onClose = null } = {}) {
    if (!this.layerEl) return;

    if (this._cleanup) {
      this._cleanup();
      this._cleanup = null;
    }

    const layer = this.layerEl;
    const isUnlockedAll = Boolean(previewAll) || isPreviewQueryEnabled() || true;

    const isChapterUnlocked = () => isUnlockedAll;

    const mobilePages = [];
    BOOK_STOPS.forEach((stop, stopIdx) => {
      if (stop.kind === 'cover') {
        mobilePages.push({ stopIdx, kind: 'cover', side: 'cover', chapterId: null, tabLabel: 'Cover' });
      } else {
        mobilePages.push({
          stopIdx,
          kind: 'page',
          side: 'left',
          chapterId: stop.chapterId,
          chapterLabel: stop.chapterLabel,
          html: stop.leftHtml,
          tabLabel: stop.tabLabel
        });
        mobilePages.push({
          stopIdx,
          kind: 'page',
          side: 'right',
          chapterId: stop.chapterId,
          chapterLabel: stop.chapterLabel,
          html: stop.rightHtml,
          tabLabel: stop.tabLabel
        });
      }
    });

    const isMobileMode = () => window.innerWidth < 860 && window.innerHeight > window.innerWidth;

    let mobileView = isMobileMode();
    let stopIdx = 0;
    let mobileIdx = 0;
    if (initialChapterId) {
      const foundStop = BOOK_STOPS.findIndex(
        (s) => s.chapterId === initialChapterId || s.tabGroup === initialChapterId
      );
      if (foundStop >= 0) {
        stopIdx = foundStop;
        const foundMobile = mobilePages.findIndex((p) => p.stopIdx === foundStop);
        if (foundMobile >= 0) mobileIdx = foundMobile;
      }
    }

    let destroyed = false;
    let isFlipping = false;
    let flipTimer = null;
    let closeTimer = null;
    let swipeStart = null;
    let lightboxOpen = false;
    try {
      localStorage.removeItem('mcluginn_scrapbook_dev_captions_v1');
      localStorage.removeItem('mcluginn_scrapbook_dev_captions_v2');
      localStorage.removeItem('mcluginn_scrapbook_dev_captions_v3');
    } catch {}
    let captionOverrides = { photos: {}, pages: {} };

    this._open = true;
    layer.innerHTML = '';
    layer.classList.remove('hidden', 'active', 'sb-closing');
    void layer.offsetWidth;
    layer.classList.add('active');
    this.onPauseMainRender?.(true);
    this.onPauseControls?.();

    const applyCaptionOverrides = (rootEl) => {
      if (!rootEl) return;

      rootEl.querySelectorAll('.sb-photo-frame[data-photo-src]').forEach((el) => {
        if (!('origStamp' in el.dataset)) {
          el.dataset.origStamp = el.dataset.photoStamp || '';
          el.dataset.origLabel = el.dataset.photoLabel || '';
        }
        const key = normalizePhotoKey(el.dataset.photoSrc);
        const ov = captionOverrides.photos[key];
        const stamp = ov && typeof ov.stamp === 'string' ? ov.stamp : el.dataset.origStamp;
        const label = ov && typeof ov.label === 'string' ? ov.label : el.dataset.origLabel;

        el.dataset.photoStamp = stamp;
        el.dataset.photoLabel = label;
        el.setAttribute('aria-label', `Inspect photo: ${stamp}`);
        const img = el.querySelector('.sb-photo-well img');
        if (img) img.alt = stamp;

        let capEl = el.querySelector('.sb-print-label');
        if (label.trim()) {
          if (!capEl) {
            capEl = document.createElement('figcaption');
            capEl.className = 'sb-print-label';
            el.appendChild(capEl);
          }
          capEl.textContent = label;
        } else if (capEl) {
          capEl.remove();
        }
      });

      rootEl.querySelectorAll('.sb-mixed-page[data-page-num]').forEach((pageEl) => {
        const pageNum = pageEl.dataset.pageKey || pageEl.dataset.pageNum;
        const noteContainer = pageEl.querySelector('.sb-collage-canvas');
        const stampEl = pageEl.querySelector('.sb-page-top-meta > .sb-stamp');
        if (!('origHeader' in pageEl.dataset)) {
          pageEl.dataset.origHeader = pageEl.dataset.pageHeader || (stampEl?.textContent ?? '');
          const origNote = pageEl.querySelector('.sb-editorial-note');
          pageEl.dataset.origNoteLines = origNote
            ? JSON.stringify([...origNote.querySelectorAll('p')].map((p) => p.textContent))
            : '[]';
          pageEl.dataset.origNoteStyle = origNote?.getAttribute('style') || '';
          pageEl.dataset.origNoteTone = pageEl.classList.contains('sb-theme-dark') ? 'dark' : 'light';
        }

        const ov = captionOverrides.pages[pageNum];
        const headerText = ov && typeof ov.headerLabel === 'string' ? ov.headerLabel : pageEl.dataset.origHeader;
        if (stampEl) stampEl.textContent = headerText;
        pageEl.dataset.pageHeader = headerText;

        let defaultLines = [];
        try {
          defaultLines = JSON.parse(pageEl.dataset.origNoteLines || '[]');
        } catch {}
        const lines = ov && Array.isArray(ov.lines) ? ov.lines : defaultLines;

        let noteEl = pageEl.querySelector('.sb-editorial-note');
        if (lines.length > 0) {
          if (!noteEl && noteContainer) {
            noteEl = document.createElement('div');
            const tone = pageEl.dataset.origNoteTone || 'light';
            noteEl.className = `sb-editorial-note sb-note-${tone}`;
            noteEl.setAttribute(
              'style',
              pageEl.dataset.origNoteStyle || 'left: 8%; right: 8%; bottom: 2.5%; z-index: 7; --sb-tilt: -0.6deg;'
            );
            noteContainer.appendChild(noteEl);
          }
          if (noteEl) {
            noteEl.style.display = '';
            noteEl.innerHTML = lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('');
          }
        } else if (noteEl) {
          noteEl.innerHTML = '';
          noteEl.style.display = 'none';
        }
      });
    };

    const renderLockedPage = (side, chapterLabel) => `
      <div class="sb-mixed-page sb-page-locked" style="--sb-page-bg: url('./assets/scrapbook/bg_parchment_ledger.jpg');">
        <div class="sb-page-edge-vignette" aria-hidden="true"></div>
        <div class="sb-page-top-meta">
          <span class="sb-margin-label">SEALED MEMORY</span>
          <span class="sb-page-num">·</span>
        </div>
        ${
          side === 'left'
            ? `
          <div class="sb-locked-envelope">
            <div class="sb-envelope-flap" aria-hidden="true"></div>
            <div class="sb-wax-seal" aria-hidden="true">M</div>
            <p class="sb-locked-title">Pages Still Sealed</p>
            <p class="sb-locked-sub">Live through <strong>${escapeHtml(chapterLabel || 'this chapter')}</strong> in the room to unlock these prints and notes.</p>
          </div>`
            : `
          <div class="sb-locked-outline">
            <span class="sb-corner-mount tl" aria-hidden="true"></span>
            <span class="sb-corner-mount tr" aria-hidden="true"></span>
            <span class="sb-corner-mount bl" aria-hidden="true"></span>
            <span class="sb-corner-mount br" aria-hidden="true"></span>
            <p class="sb-locked-ghost">Reserved for memories ahead.</p>
          </div>`
        }
      </div>
    `;

    const getSpreadFaceHtml = (idx, side) => {
      const stop = BOOK_STOPS[idx];
      if (!stop) return '';
      if (stop.kind === 'cover') return renderCoverMarkup(true);
      if (!isChapterUnlocked(stop.chapterId)) {
        return renderLockedPage(side, stop.chapterLabel);
      }
      return side === 'left' ? stop.leftHtml : stop.rightHtml;
    };

    const renderCoverMarkup = (insideLeaf = false) => `
      <div class="sb-cover-book ${insideLeaf ? 'sb-cover-in-leaf' : ''}" id="${insideLeaf ? '' : 'sb-cover-card'}">
        <span class="sb-brass-corner tl" aria-hidden="true"></span>
        <span class="sb-brass-corner tr" aria-hidden="true"></span>
        <span class="sb-brass-corner bl" aria-hidden="true"></span>
        <span class="sb-brass-corner br" aria-hidden="true"></span>
        <div class="sb-cover-spine" aria-hidden="true"></div>
        <div class="sb-cover-stitch">
          <span class="sb-foil-kicker">MEMORY ALBUM · VOL. I</span>
          <h2 class="sb-foil-title">Then<br />to Now</h2>
          <div class="sb-foil-rule"></div>
          <p class="sb-foil-name">Mc Luginn Seña</p>
          ${
            insideLeaf
              ? ''
              : `<button type="button" class="sb-cover-open-cta" id="btn-sb-open-cover">Open Album ›</button>`
          }
        </div>
        <div class="sb-ribbon-tail" aria-hidden="true"></div>
      </div>
    `;

    const totalSpreads = BOOK_STOPS.filter((s) => s.kind === 'spread').length;
    const totalMobilePages = mobilePages.filter((p) => p.kind === 'page').length;

    const getCurrentStopIndex = () => (mobileView ? mobilePages[mobileIdx]?.stopIdx ?? 0 : stopIdx);

    const buildTabsMarkup = () => {
      const curStop = getCurrentStopIndex();
      const curTabGroup = BOOK_STOPS[curStop]?.tabGroup ?? null;

      return BOOK_STOPS.map((s, idx) => {
        if (s.hiddenTab) return '';
        const isActive = curTabGroup ? curTabGroup === s.tabGroup : curStop === idx;
        const locked = s.chapterId && !isChapterUnlocked(s.chapterId);
        return `
          <button
            type="button"
            class="sb-tab-btn ${isActive ? 'active' : ''} ${locked ? 'locked' : ''}"
            data-jump-stop="${idx}"
            title="${escapeHtml(s.chapterLabel || s.tabLabel)}"
          >
            ${escapeHtml(s.tabLabel)}
          </button>
        `;
      }).join('');
    };

    const getSpreadLabel = () => {
      if (mobileView) {
        const p = mobilePages[mobileIdx];
        if (!p) return '';
        if (p.kind === 'cover') return 'Front Cover';
        return `${p.chapterLabel || p.tabLabel} · ${mobileIdx} / ${totalMobilePages}`;
      }
      const s = BOOK_STOPS[stopIdx];
      if (!s) return '';
      if (s.kind === 'cover') return 'Front Cover · Tap to open';
      return `${s.chapterLabel} · Spread ${stopIdx} of ${totalSpreads}`;
    };

    const renderLightbox = () => {
      let box = layer.querySelector('#sb-lightbox');
      if (!box) {
        box = document.createElement('div');
        box.id = 'sb-lightbox';
        box.className = 'sb-lightbox hidden';
        box.innerHTML = `
          <div class="sb-lightbox-card">
            <button type="button" class="sb-close-btn sb-lightbox-close" id="btn-sb-lightbox-close" aria-label="Close photo">Close ✕</button>
            <img class="sb-lightbox-img" id="sb-lightbox-img" alt="" />
          </div>
        `;
        layer.appendChild(box);

        box.addEventListener('click', (e) => {
          if (e.target === box || e.target.closest('#btn-sb-lightbox-close')) {
            sound.playClick();
            closeLightbox();
          }
        });
      }
      return box;
    };

    const openLightbox = (src, altText = '') => {
      const box = renderLightbox();
      const imgEl = box.querySelector('#sb-lightbox-img');
      imgEl.src = src;
      imgEl.alt = altText;

      lightboxOpen = true;
      box.classList.remove('hidden');
      requestAnimationFrame(() => box.classList.add('open'));
    };

    const closeLightbox = () => {
      const box = layer.querySelector('#sb-lightbox');
      if (!box) return;
      lightboxOpen = false;
      box.classList.remove('open');
      box.classList.add('hidden');
    };

    const attachBodyInteractions = () => {
      const stage = layer.querySelector('#sb-stage');
      if (!stage) return;

      stage.querySelectorAll('.sb-photo-frame[data-photo-src]').forEach((el) => {
        const inspect = (e) => {
          e.stopPropagation();
          if (isFlipping) return;
          sound.playTapeStick();
          openLightbox(el.dataset.photoSrc, el.dataset.photoStamp || '');
        };
        el.addEventListener('click', inspect);
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inspect(e);
          }
        });
      });

      stage.querySelector('#btn-sb-open-cover')?.addEventListener('click', (e) => {
        e.stopPropagation();
        stepNext();
      });

      stage.querySelector('#sb-cover-card')?.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        stepNext();
      });

      stage.querySelector('#sb-corner-prev')?.addEventListener('click', (e) => {
        e.stopPropagation();
        stepPrev();
      });

      stage.querySelector('#sb-corner-next')?.addEventListener('click', (e) => {
        e.stopPropagation();
        stepNext();
      });
    };

    const renderCurrentBook = () => {
      if (destroyed) return;
      const chromeTop = layer.querySelector('#sb-chrome-top');
      const stage = layer.querySelector('#sb-stage');
      const footerInfo = layer.querySelector('#sb-spread-label');
      const prevBtn = layer.querySelector('#btn-sb-prev');
      const nextBtn = layer.querySelector('#btn-sb-next');

      if (chromeTop) {
        const tabsEl = chromeTop.querySelector('#sb-tabs');
        if (tabsEl) tabsEl.innerHTML = buildTabsMarkup();
        chromeTop.querySelectorAll('[data-jump-stop]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const target = Number(btn.dataset.jumpStop);
            jumpToStop(target);
          });
        });
      }

      if (footerInfo) {
        footerInfo.textContent = getSpreadLabel();
      }

      if (!mobileView) {
        if (prevBtn) prevBtn.disabled = stopIdx <= 0;
        if (nextBtn) nextBtn.disabled = stopIdx >= BOOK_STOPS.length - 1;

        const cur = BOOK_STOPS[stopIdx];
        if (cur.kind === 'cover') {
          stage.innerHTML = `<div class="sb-single-book-slot">${renderCoverMarkup(false)}</div>`;
        } else {
          const unlocked = isChapterUnlocked(cur.chapterId);
          const leftHtml = unlocked ? cur.leftHtml : renderLockedPage('left', cur.chapterLabel);
          const rightHtml = unlocked ? cur.rightHtml : renderLockedPage('right', cur.chapterLabel);
          stage.innerHTML = `
            <div class="sb-open-book" id="sb-open-book">
              <div class="sb-page-stack-rim left" aria-hidden="true"></div>
              <div class="sb-page-stack-rim right" aria-hidden="true"></div>
              <div class="sb-page sb-page-left" id="sb-static-left">${leftHtml}</div>
              <div class="sb-page sb-page-right" id="sb-static-right">${rightHtml}</div>
              <div class="sb-spine-gutter" aria-hidden="true"></div>
              <button type="button" class="sb-corner-turn sb-corner-prev" id="sb-corner-prev" aria-label="Previous spread" title="Turn back"></button>
              <button type="button" class="sb-corner-turn sb-corner-next" id="sb-corner-next" aria-label="Next spread" title="Turn page"></button>
            </div>
          `;
        }
      } else {
        if (prevBtn) prevBtn.disabled = mobileIdx <= 0;
        if (nextBtn) nextBtn.disabled = mobileIdx >= mobilePages.length - 1;

        const p = mobilePages[mobileIdx];
        if (p.kind === 'cover') {
          stage.innerHTML = `<div class="sb-mobile-sheet" id="sb-mobile-sheet">${renderCoverMarkup(false)}</div>`;
        } else {
          const unlocked = isChapterUnlocked(p.chapterId);
          const inner = unlocked ? p.html : renderLockedPage(p.side, p.chapterLabel);
          stage.innerHTML = `
            <div class="sb-mobile-book" id="sb-mobile-sheet">
              <div class="sb-page sb-page-single ${p.side === 'right' ? 'is-right' : 'is-left'}">${inner}</div>
              <button type="button" class="sb-corner-turn sb-corner-prev" id="sb-corner-prev" aria-label="Previous page"></button>
              <button type="button" class="sb-corner-turn sb-corner-next" id="sb-corner-next" aria-label="Next page"></button>
            </div>
          `;
        }
      }

      applyCaptionOverrides(stage);
      attachBodyInteractions();
    };

    const settleFlip = (applyNewState) => {
      if (flipTimer) {
        clearTimeout(flipTimer);
        flipTimer = null;
      }
      if (destroyed) return;
      applyNewState();
      isFlipping = false;
      renderCurrentBook();
    };

    const animateDesktopFlip = (targetStopIdx) => {
      const fromIdx = stopIdx;
      const forward = targetStopIdx > fromIdx;
      const fromStop = BOOK_STOPS[fromIdx];
      const toStop = BOOK_STOPS[targetStopIdx];
      const stage = layer.querySelector('#sb-stage');

      if (fromStop.kind === 'spread' && toStop.kind === 'spread' && stage) {
        const bookEl = stage.querySelector('#sb-open-book');
        if (bookEl) {
          isFlipping = true;
          sound.playPageFlip();

          const staticLeft = bookEl.querySelector('#sb-static-left');
          const staticRight = bookEl.querySelector('#sb-static-right');

          const leaf = document.createElement('div');
          leaf.className = `sb-flip-leaf ${forward ? 'flip-next' : 'flip-prev'}`;

          if (forward) {
            const frontHtml = getSpreadFaceHtml(fromIdx, 'right');
            const backHtml = getSpreadFaceHtml(targetStopIdx, 'left');
            staticRight.innerHTML = getSpreadFaceHtml(targetStopIdx, 'right');
            leaf.innerHTML = `
              <div class="sb-leaf-face sb-leaf-front sb-page sb-page-right">${frontHtml}</div>
              <div class="sb-leaf-face sb-leaf-back sb-page sb-page-left">${backHtml}</div>
            `;
          } else {
            const frontHtml = getSpreadFaceHtml(fromIdx, 'left');
            const backHtml = getSpreadFaceHtml(targetStopIdx, 'right');
            staticLeft.innerHTML = getSpreadFaceHtml(targetStopIdx, 'left');
            leaf.innerHTML = `
              <div class="sb-leaf-face sb-leaf-front sb-page sb-page-left">${frontHtml}</div>
              <div class="sb-leaf-face sb-leaf-back sb-page sb-page-right">${backHtml}</div>
            `;
          }

          bookEl.appendChild(leaf);
          applyCaptionOverrides(bookEl);
          void leaf.offsetWidth;
          leaf.classList.add('flipping');

          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            settleFlip(() => {
              stopIdx = targetStopIdx;
            });
          };

          leaf.addEventListener('transitionend', finish, { once: true });
          flipTimer = setTimeout(finish, 740);
          return;
        }
      }

      if (stage) {
        isFlipping = true;
        sound.playPageFlip();

        if (fromStop.kind === 'cover' && toStop.kind === 'spread') {
          stage.innerHTML = `
            <div class="sb-open-book">
              <div class="sb-page-stack-rim left" aria-hidden="true"></div>
              <div class="sb-page-stack-rim right" aria-hidden="true"></div>
              <div class="sb-page sb-page-left">${getSpreadFaceHtml(targetStopIdx, 'left')}</div>
              <div class="sb-page sb-page-right">${getSpreadFaceHtml(targetStopIdx, 'right')}</div>
              <div class="sb-spine-gutter" aria-hidden="true"></div>
              <div class="sb-flip-leaf flip-next sb-cover-leaf" id="sb-cover-leaf">
                <div class="sb-leaf-face sb-leaf-front">${renderCoverMarkup(true)}</div>
                <div class="sb-leaf-face sb-leaf-back sb-page sb-page-left">${getSpreadFaceHtml(targetStopIdx, 'left')}</div>
              </div>
            </div>
          `;
          const leaf = stage.querySelector('#sb-cover-leaf');
          applyCaptionOverrides(stage);
          void leaf.offsetWidth;
          leaf.classList.add('flipping');
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            settleFlip(() => {
              stopIdx = targetStopIdx;
            });
          };
          leaf.addEventListener('transitionend', finish, { once: true });
          flipTimer = setTimeout(finish, 740);
          return;
        }

        const slot = stage.firstElementChild;
        if (slot) {
          slot.classList.add(forward ? 'sb-cover-exit-next' : 'sb-cover-exit-prev');
          flipTimer = setTimeout(() => {
            settleFlip(() => {
              stopIdx = targetStopIdx;
            });
          }, 260);
          return;
        }
      }

      stopIdx = targetStopIdx;
      renderCurrentBook();
    };

    const animateMobileFlip = (targetMobileIdx) => {
      const forward = targetMobileIdx > mobileIdx;
      const stage = layer.querySelector('#sb-stage');
      const curSheet = stage?.querySelector('#sb-mobile-sheet');

      if (!stage || !curSheet) {
        mobileIdx = targetMobileIdx;
        stopIdx = mobilePages[mobileIdx].stopIdx;
        renderCurrentBook();
        return;
      }

      isFlipping = true;
      sound.playPageFlip();
      curSheet.classList.add(forward ? 'sb-mobile-turn-next' : 'sb-mobile-turn-prev');

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        settleFlip(() => {
          mobileIdx = targetMobileIdx;
          stopIdx = mobilePages[mobileIdx].stopIdx;
        });
      };

      curSheet.addEventListener('animationend', finish, { once: true });
      flipTimer = setTimeout(finish, 420);
    };

    const stepNext = () => {
      if (destroyed || isFlipping || lightboxOpen) return;
      if (mobileView) {
        if (mobileIdx >= mobilePages.length - 1) return;
        animateMobileFlip(mobileIdx + 1);
      } else {
        if (stopIdx >= BOOK_STOPS.length - 1) return;
        animateDesktopFlip(stopIdx + 1);
      }
    };

    const stepPrev = () => {
      if (destroyed || isFlipping || lightboxOpen) return;
      if (mobileView) {
        if (mobileIdx <= 0) return;
        animateMobileFlip(mobileIdx - 1);
      } else {
        if (stopIdx <= 0) return;
        animateDesktopFlip(stopIdx - 1);
      }
    };

    const jumpToStop = (targetStop) => {
      if (destroyed || isFlipping || lightboxOpen) return;
      const clamped = Math.max(0, Math.min(BOOK_STOPS.length - 1, targetStop));
      if (mobileView) {
        const targetMob = mobilePages.findIndex((p) => p.stopIdx === clamped);
        if (targetMob < 0 || targetMob === mobileIdx) return;
        animateMobileFlip(targetMob);
      } else {
        if (clamped === stopIdx) return;
        animateDesktopFlip(clamped);
      }
    };

    const beginClose = () => {
      if (destroyed || closeTimer) return;
      sound.playClick();
      layer.classList.add('sb-closing');
      closeTimer = setTimeout(() => {
        closeTimer = null;
        if (!destroyed) {
          this.close();
          onClose?.();
        }
      }, 240);
    };

    layer.innerHTML = `
      <div class="sb-backdrop-scrim" id="sb-backdrop-scrim">
        <header class="sb-chrome-top" id="sb-chrome-top">
          <div class="sb-brand">
            <span class="sb-brand-kicker">MEMORY ALBUM</span>
            <span class="sb-brand-sub">Then to Now</span>
          </div>
          <nav class="sb-tabs" id="sb-tabs" aria-label="Album chapters"></nav>
          <button type="button" class="sb-close-btn" id="btn-sb-close" aria-label="Close Scrapbook">Close ✕</button>
        </header>

        <main class="sb-book-viewport" id="sb-book-viewport">
          <div class="sb-stage" id="sb-stage"></div>
        </main>

        <footer class="sb-chrome-bottom">
          <button type="button" class="sb-nav-pill" id="btn-sb-prev">‹ Prev</button>
          <span class="sb-spread-label" id="sb-spread-label"></span>
          <button type="button" class="sb-nav-pill sb-nav-primary" id="btn-sb-next">Next ›</button>
        </footer>
      </div>
    `;

    renderLightbox();
    renderCurrentBook();

    // Fetch saved project caption file asynchronously and apply page notes & border labels
    fetch(`./assets/personal/scrapbook_captions.json?t=${Date.now()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((fileData) => {
        if (destroyed || !fileData) return;
        captionOverrides = sanitizeOverrides(fileData);
        applyCaptionOverrides(layer.querySelector('#sb-stage'));
      })
      .catch(() => {});

    const scrimEl = layer.querySelector('#sb-backdrop-scrim');
    const viewportEl = layer.querySelector('#sb-book-viewport');
    layer.querySelector('#btn-sb-close')?.addEventListener('click', beginClose);
    layer.querySelector('#btn-sb-prev')?.addEventListener('click', stepPrev);
    layer.querySelector('#btn-sb-next')?.addEventListener('click', stepNext);

    scrimEl?.addEventListener('click', (e) => {
      if (e.target === scrimEl || e.target === viewportEl) {
        beginClose();
      }
    });

    const onPointerDown = (e) => {
      if (lightboxOpen || isFlipping) return;
      if (
        e.target.closest('button') ||
        e.target.closest('.sb-photo-frame') ||
        e.target.closest('input, textarea')
      ) {
        return;
      }
      swipeStart = { x: e.clientX, y: e.clientY, t: performance.now() };
    };

    const onPointerUp = (e) => {
      if (!swipeStart || lightboxOpen || isFlipping) {
        swipeStart = null;
        return;
      }
      const dx = e.clientX - swipeStart.x;
      const dy = e.clientY - swipeStart.y;
      const dt = performance.now() - swipeStart.t;
      swipeStart = null;
      if (dt < 550 && Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        if (dx < 0) stepNext();
        else stepPrev();
      }
    };

    const onTouchStartViewport = (e) => {
      if (lightboxOpen || isFlipping) return;
      if (
        e.target.closest('button') ||
        e.target.closest('.sb-photo-frame') ||
        e.target.closest('input, textarea')
      ) {
        return;
      }
      const x = e.touches?.[0]?.clientX;
      if (typeof x === 'number' && (x < 36 || x > window.innerWidth - 36)) {
        e.preventDefault();
      }
    };

    const onTouchMoveViewport = (e) => {
      if (swipeStart && !lightboxOpen && !isFlipping) {
        e.preventDefault();
      }
    };

    viewportEl?.addEventListener('pointerdown', onPointerDown);
    viewportEl?.addEventListener('pointerup', onPointerUp);
    viewportEl?.addEventListener('touchstart', onTouchStartViewport, { passive: false });
    viewportEl?.addEventListener('touchmove', onTouchMoveViewport, { passive: false });

    const onKeyDown = (e) => {
      if (destroyed) return;
      const tag = document.activeElement?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA';

      if (e.key === 'Escape') {
        e.preventDefault();
        if (lightboxOpen) {
          sound.playClick();
          closeLightbox();
        } else {
          beginClose();
        }
        return;
      }
      if (typing) return;
      if (lightboxOpen) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        stepNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const onResize = () => {
      if (destroyed || isFlipping) return;
      const nextMobile = isMobileMode();
      if (nextMobile !== mobileView) {
        mobileView = nextMobile;
        if (mobileView) {
          const found = mobilePages.findIndex((p) => p.stopIdx === stopIdx);
          mobileIdx = found >= 0 ? found : 0;
        } else {
          stopIdx = mobilePages[mobileIdx]?.stopIdx ?? stopIdx;
        }
        renderCurrentBook();
      }
    };
    window.addEventListener('resize', onResize);

    this._cleanup = () => {
      destroyed = true;
      if (flipTimer) {
        clearTimeout(flipTimer);
        flipTimer = null;
      }
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      viewportEl?.removeEventListener('pointerdown', onPointerDown);
      viewportEl?.removeEventListener('pointerup', onPointerUp);
      viewportEl?.removeEventListener('touchstart', onTouchStartViewport);
      viewportEl?.removeEventListener('touchmove', onTouchMoveViewport);
    };
  }
}

const main = {
  paragraph: [
    'p',
    'box-sizing:border-box;overflow-wrap:anywhere;text-indent:0;font-family:"PingFang SC","Microsoft YaHei","Helvetica Neue",Arial,sans-serif;font-size:15px;font-weight:400;text-align:center;color:#354139;line-height:2;letter-spacing:1px;text-wrap:pretty;margin:0;padding:10px 18px;',
    [ '$text' ],
    {}
  ],
  paragraphLast: [
    'p',
    'box-sizing:border-box;overflow-wrap:anywhere;text-indent:0;font-family:"PingFang SC","Microsoft YaHei","Helvetica Neue",Arial,sans-serif;font-size:15px;font-weight:400;text-align:center;color:#354139;line-height:2;letter-spacing:1px;text-wrap:pretty;margin:0;padding:10px 18px 28px;',
    [ '$text' ],
    {}
  ],
  h1: [
    'h1',
    'box-sizing:border-box;text-indent:0;overflow-wrap:anywhere;text-wrap:balance;text-align:center;color:#25482e;margin:0;padding:42px 18px 5px;font-family:"Arial Black","PingFang SC","Microsoft YaHei","Helvetica Neue",Arial,sans-serif;font-size:23px;font-weight:800;letter-spacing:2.2px;line-height:1.44;',
    [ '$text' ],
    {}
  ],
  h2: [
    'section',
    'padding:19px 16px 13px;margin:0;',
    [
      [
        'h2',
        'box-sizing:border-box;text-indent:0;overflow-wrap:anywhere;text-wrap:balance;text-align:center;color:#25482e;margin:0;font-family:"Songti SC","STSong","SimSun",serif;font-size:19px;font-weight:700;letter-spacing:1.2px;line-height:1.55;',
        [ '$text' ],
        {}
      ],
      [
        'section',
        'height:3px;width:26px;margin:15px auto 0;background-color:#25482e',
        [],
        { 'aria-hidden': 'true', 'data-decorative': 'true' }
      ]
    ],
    {}
  ],
  h3: [
    'h3',
    'box-sizing:border-box;text-indent:0;overflow-wrap:anywhere;text-wrap:balance;text-align:center;color:#25482e;margin:0;padding:24px 16px 9px;font-family:"PingFang SC","Microsoft YaHei","Helvetica Neue",Arial,sans-serif;font-size:17px;font-weight:600;letter-spacing:1px;line-height:1.65;',
    [ '$text' ],
    {}
  ],
  h4: [
    'h4',
    'box-sizing:border-box;text-indent:0;overflow-wrap:anywhere;text-wrap:balance;text-align:center;color:#25482e;margin:0;padding:18px 16px 8px;font-family:"Songti SC","STSong","SimSun",serif;font-size:16px;font-weight:700;letter-spacing:1px;line-height:1.7;',
    [ '$text' ],
    {}
  ],
  image: [
    'img',
    'display:block;box-sizing:border-box;width:90%;max-width:100%;height:auto;object-fit:contain;margin:22px auto 18px;padding:0;border-radius:10px;',
    [],
    { src: '$image' }
  ],
  divider: [
    'section',
    'height:4px;text-align:center;margin:28px auto 38px;',
    [
      [
        'section',
        'width:4px;height:4px;margin:auto;border-radius:50%;background-color:#65845b;box-shadow:-12px 0 #91aa84,12px 0 #91aa84,-24px 0 #cedbd1,24px 0 #cedbd1',
        [],
        { 'aria-hidden': 'true', 'data-decorative': 'true' }
      ]
    ],
    { 'aria-hidden': 'true', 'data-decorative': 'true' }
  ],
  list: [ 'section', 'box-sizing:border-box;padding:0 14px;margin:10px 0;', [ '$children' ], {} ],
  steps: [ 'section', 'box-sizing:border-box;padding:0 14px;margin:10px 0;', [ '$children' ], {} ],
  listItem: [
    'section',
    'display:flex;align-items:flex-start;box-sizing:border-box;margin:7px 0;text-align:left;letter-spacing:.5px;line-height:1.93;font:inherit;color:#354139',
    [
      [
        'section',
        'box-sizing:border-box;flex:0 0 24px;font-weight:600;font-size:15px;line-height:29px;color:#386448;text-align:center;font-family:Georgia,serif;',
        [
          [
            'section',
            'width:7px;height:7px;box-sizing:border-box;border-radius:50%;margin:11px auto 0;border:2px solid #65845b',
            [],
            { 'aria-hidden': 'true', 'data-decorative': 'true' }
          ]
        ],
        { 'aria-hidden': 'true', 'data-decorative': 'true' }
      ],
      [
        'section',
        'min-width:0;flex:1;line-height:1.93;font-size:15px;text-align:left;font-weight:400;letter-spacing:.5px;color:#354139',
        [ '$text' ],
        {}
      ]
    ],
    {}
  ],
  listItemLast: [
    'section',
    'display:flex;align-items:flex-start;box-sizing:border-box;margin:7px 0;text-align:left;letter-spacing:.5px;line-height:1.93;font:inherit;color:#354139',
    [
      [
        'section',
        'box-sizing:border-box;flex:0 0 24px;font-weight:600;font-size:15px;line-height:29px;color:#386448;text-align:center;font-family:Georgia,serif;',
        [
          [
            'section',
            'width:7px;height:7px;box-sizing:border-box;border-radius:50%;margin:11px auto 0;border:2px solid #65845b',
            [],
            { 'aria-hidden': 'true', 'data-decorative': 'true' }
          ]
        ],
        { 'aria-hidden': 'true', 'data-decorative': 'true' }
      ],
      [
        'section',
        'min-width:0;flex:1;line-height:1.93;font-size:15px;text-align:left;font-weight:400;letter-spacing:.5px;color:#354139',
        [ '$text' ],
        {}
      ]
    ],
    {}
  ],
  stepsItem: [
    'section',
    'display:flex;align-items:flex-start;box-sizing:border-box;margin:7px 0;text-align:left;letter-spacing:.5px;line-height:1.93;font:inherit;color:#354139',
    [
      [
        'section',
        'box-sizing:border-box;flex:0 0 24px;font-weight:600;font-size:15px;line-height:29px;color:#386448;text-align:center;font-family:Georgia,serif;',
        [ '$itemNumber' ],
        { 'aria-hidden': 'true', 'data-decorative': 'true' }
      ],
      [
        'section',
        'min-width:0;flex:1;line-height:1.93;font-size:15px;text-align:left;font-weight:400;letter-spacing:.5px;color:#354139',
        [ '$text' ],
        {}
      ]
    ],
    {}
  ],
  stepsItemLast: [
    'section',
    'display:flex;align-items:flex-start;box-sizing:border-box;margin:7px 0;text-align:left;letter-spacing:.5px;line-height:1.93;font:inherit;color:#354139',
    [
      [
        'section',
        'box-sizing:border-box;flex:0 0 24px;font-weight:600;font-size:15px;line-height:29px;color:#386448;text-align:center;font-family:Georgia,serif;',
        [ '$itemNumber' ],
        { 'aria-hidden': 'true', 'data-decorative': 'true' }
      ],
      [
        'section',
        'min-width:0;flex:1;line-height:1.93;font-size:15px;text-align:left;font-weight:400;letter-spacing:.5px;color:#354139',
        [ '$text' ],
        {}
      ]
    ],
    {}
  ],
};

const card = {
  paragraph: [
    'p',
    'box-sizing:border-box;overflow-wrap:anywhere;text-indent:0;font-family:"PingFang SC","Microsoft YaHei","Helvetica Neue",Arial,sans-serif;font-size:15px;font-weight:400;text-align:center;color:#354139;line-height:2;letter-spacing:1px;text-wrap:pretty;margin:0;padding:8px 18px 12px;color:#ffffff;font-size:14px;line-height:2.18;letter-spacing:1px;font-weight:400;font-style:italic;background-color:#214428;padding:16px 20px 3px;',
    [ '$text' ],
    {}
  ],
  paragraphLast: [
    'section',
    'margin:0;padding:0 0 92px;background-color:#214428;background-image:linear-gradient(180deg,#214428 0%,#214428 38%,#04120d 85%);',
    [
      [
        'p',
        'box-sizing:border-box;overflow-wrap:anywhere;text-indent:0;font-family:"PingFang SC","Microsoft YaHei","Helvetica Neue",Arial,sans-serif;font-size:15px;font-weight:400;text-align:center;color:#354139;line-height:2;letter-spacing:1px;text-wrap:pretty;margin:0;padding:8px 18px 12px;color:#ffffff;font-size:14px;line-height:2.18;letter-spacing:1px;font-weight:400;font-style:italic;',
        [ '$text' ],
        {}
      ],
      [
        'section',
        'margin:17px auto 0;width:74%;max-width:315px;background-image:url(@asset:player);background-size:100% auto;background-repeat:no-repeat;background-position:center top;aspect-ratio:300/71;',
        [],
        { 'aria-hidden': 'true', 'data-decorative': 'true' }
      ]
    ],
    {}
  ],
  h1: [
    'section',
    'margin:0;padding:0 0 18px;background-color:#214428;background-image:url(@asset:horizon);background-repeat:no-repeat;background-size:100% 100%;',
    [
      [
        'section',
        'box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:275px;padding:124px 0 53px;margin:0;text-align:center;background-image:url(@asset:vinyl);background-size:220px 275px;background-position:center top;background-repeat:no-repeat;',
        [
          [
            'h1',
            'box-sizing:border-box;text-indent:0;overflow-wrap:anywhere;font-family:"Kaiti SC","STKaiti","KaiTi","Songti SC",serif;color:#ffffff;text-align:center;font-size:22px;line-height:1.38;font-weight:700;letter-spacing:2px;width:176px;max-width:90%;text-wrap:balance;text-shadow:0 1px 4px #000000,0 0 2px #000000;margin:0 auto;',
            [ '$text' ],
            {}
          ]
        ],
        {}
      ]
    ],
    {}
  ],
  h2: main.h2,
  h3: main.h3,
  h4: main.h4,
  image: [
    'img',
    'display:block;box-sizing:border-box;max-width:100%;height:auto;object-fit:contain;width:72%;margin:55px auto 20px;transform:translateX(8%);border-radius:14px;box-shadow:-42px -30px 0 0 #91aa84;',
    [],
    { src: '$image' }
  ],
  divider: main.divider,
  list: main.list,
  steps: main.steps,
  listItem: main.listItem,
  listItemLast: main.listItemLast,
  stepsItem: main.stepsItem,
  stepsItemLast: main.stepsItemLast,
};

const quote = {
  paragraph: [
    'p',
    'box-sizing:border-box;overflow-wrap:anywhere;text-indent:0;font-family:"PingFang SC","Microsoft YaHei","Helvetica Neue",Arial,sans-serif;font-size:15px;font-weight:400;text-align:center;color:#354139;line-height:2;letter-spacing:1px;text-wrap:pretty;font-family:"Songti SC","STSong","SimSun",serif;margin:0;padding:4px 4px 10px;line-height:1.68;',
    [ '$text' ],
    {}
  ],
  paragraphLast: [
    'p',
    'box-sizing:border-box;overflow-wrap:anywhere;text-indent:0;font-family:"PingFang SC","Microsoft YaHei","Helvetica Neue",Arial,sans-serif;font-size:15px;font-weight:400;text-align:center;color:#354139;line-height:2;letter-spacing:1px;text-wrap:pretty;font-family:"Songti SC","STSong","SimSun",serif;margin:0;padding:9px 10px;line-height:1.7;font-weight:600;color:#25482e;background-color:var(--weui-BG-2,#eff2ed);border-radius:7px;',
    [ '$text' ],
    {}
  ],
  h1: [
    'section',
    'display:flex;align-items:flex-start;margin:0 0 3px;',
    [
      [
        'section',
        'flex:0 0 24%;aspect-ratio:1/1;border-radius:9px;margin:-46px 12px 0 0;background-color:#91aa84;background-image:url(@asset:stamp);background-repeat:no-repeat;background-size:cover;',
        [],
        { 'aria-hidden': 'true', 'data-decorative': 'true' }
      ],
      [
        'h1',
        'box-sizing:border-box;text-indent:0;overflow-wrap:anywhere;min-width:0;flex:1;color:#25482e;margin:0;font-family:Georgia,"Songti SC","STSong","SimSun",serif;font-weight:700;letter-spacing:2px;font-size:22px;line-height:1.25;text-align:left;',
        [ '$text' ],
        {}
      ]
    ],
    {}
  ],
  h2: main.h2,
  h3: main.h3,
  h4: main.h4,
  image: [
    'img',
    'display:block;box-sizing:border-box;max-width:100%;height:auto;object-fit:contain;width:100%;margin:6px auto 18px;border-radius:16px;',
    [],
    { src: '$image' }
  ],
  divider: main.divider,
  list: main.list,
  steps: main.steps,
  listItem: main.listItem,
  listItemLast: main.listItemLast,
  stepsItem: main.stepsItem,
  stepsItemLast: main.stepsItemLast,
};

export default {
  id: 'grass-vinyl',
  name: '草野黑胶',
  category: 'original',
  description: '黑胶唱片、草坡影调和错位相纸。提示卡内的一级标题与末段组成唱片封面，引用配图是专辑卡，单独卡片配图有错位色板。',
  suitableFor: [ '歌单随笔', '胶片相册', '抒情故事' ],
  layout: { pageMargin: 0, panel: null },
  tokens: {
    outer: 'box-sizing:border-box;font-family:"PingFang SC","Microsoft YaHei","Helvetica Neue",Arial,sans-serif;font-size:15px;color:#354139;font-weight:400;line-height:2;letter-spacing:1px;text-indent:0;overflow-wrap:anywhere;background-color:var(--weui-BG-1,#ffffff);padding:0 0 14px;margin:0;',
    inline: {
      strong: 'font-weight:700;color:inherit;',
      headingStrong: 'font-weight:800;color:inherit;',
      em: 'font-family:"Kaiti SC","STKaiti","KaiTi","Songti SC",serif;font-style:italic;color:inherit;letter-spacing:2px;',
      link: 'color:inherit;text-underline-offset:.22em;text-decoration:underline;',
      code: 'font-family:Menlo,monospace;font-size:.92em;letter-spacing:0;color:inherit;padding:1px 2px;border-bottom:1px solid #91aa84;'
    },
    blocks: {
      caption: 'width:84%;margin:0 auto 26px;background-color:#386448;color:#ffffff;font-family:"Kaiti SC","STKaiti","KaiTi","Songti SC",serif;font-size:15px;line-height:1.65;letter-spacing:1px;text-align:center;padding:10px 16px;box-sizing:border-box;border-radius:6px;background-image:radial-gradient(circle 1.6px at 12px 10px,#ffffff 72%,transparent 100%),radial-gradient(circle 1.6px at 12px calc(100% - 10px),#ffffff 72%,transparent 100%),radial-gradient(circle 1.6px at calc(100% - 12px) 10px,#ffffff 72%,transparent 100%),radial-gradient(circle 1.6px at calc(100% - 12px) calc(100% - 10px),#ffffff 72%,transparent 100%);',
      tableFrame: 'padding:0 15px;',
      table: 'font-size:14px;line-height:1.68;',
      tableCell: 'color:#354139;padding:8px 6px;border:1px solid #cedbd1;letter-spacing:.2px;',
      tableHeader: 'background-color:var(--weui-BG-2,#eff2ed);color:#25482e;font-weight:600;',
      codeBlock: 'font-family:Menlo,Monaco,monospace;font-size:13px;padding:13px 15px;background-color:var(--weui-BG-2,#f5f7ef);color:#354139;letter-spacing:0;text-align:left;margin:16px;border-radius:8px;'
    },
    containers: {
      card: [
        [ 'section', 'margin:0;box-sizing:border-box;display:flow-root;', [ '$children' ], {} ],
        null
      ],
      quote: [
        [
          'section',
          'box-sizing:border-box;margin:32px 0;padding:57px 7% 42px;background-color:#214428;background-image:linear-gradient(180deg,#ffffff 0%,rgba(255,255,255,0) 30%),url(@asset:sleeve);background-repeat:no-repeat;background-size:100% 100%;',
          [
            [
              'section',
              'padding:18px 6% 20px;background-color:var(--weui-BG-1,#ffffff);border-radius:17px;',
              [ '$children' ],
              {}
            ]
          ],
          {}
        ],
        null
      ]
    },
    numbered: [],
    roles: { main, card, quote, quotedCard: quote }
  },
  capabilities: [ 'fontSize', 'color', 'borderColor', 'borderWidth', 'pageMargin', 'card', 'butterfly', 'table' ],
  provenance: {
    assets: {
      horizon: {
        path: 'assets/horizon.png',
        hash: 'sha256-2a24b41c3ff0dd28ec56110d76abe8ecd0fa2580179880f416f8dd6461449cac'
      },
      sleeve: {
        path: 'assets/sleeve.png',
        hash: 'sha256-bba6f36d73f77564bc9df054e27dca7d3368113709b344bc3be23729503c85b0'
      },
      stamp: {
        path: 'assets/stamp.png',
        hash: 'sha256-5a23df6cded7c6fc1a5ab7b86b8d7c0d9d416a608a6ec4b2dcdd4e24345882bb'
      },
      vinyl: {
        path: 'assets/vinyl.png',
        hash: 'sha256-52aacd4e9cf823781610082db382e9bba8790716713ed82fef773ee304120b83'
      },
      player: {
        path: 'assets/player.png',
        hash: 'sha256-1676130f7e09c8496c49ad37add8d1de5d8831a1a3345bc5f24ba153e651b486'
      }
    }
  },
  themes: [
    { id: null, name: '青野', main: '#25482e', detail: '#b2cf87' },
    {
      id: 'lagoon',
      name: '潮汐',
      main: '#124563',
      detail: '#9dddde',
      colors: {
        '#25482e': '#124563',
        '#386448': '#165975',
        '#65845b': '#478298',
        '#214428': '#164259',
        '#04120d': '#041428',
        '#91aa84': '#89b8c4',
        '#b2cf87': '#9dddde',
        '#cedbd1': '#deeaf2',
        '#354139': '#273c47',
        '#eff2ed': '#e4f2f5',
        '#f5f7ef': '#f5f9fc',
        '#071810': '#06192e',
        '#0b1d13': '#081f33',
        '#0e2316': '#0a2439',
        '#112919': '#0c293e',
        '#152f1c': '#0e2e44',
        '#183420': '#10344a',
        '#1b3a23': '#12394f',
        '#1f4026': '#143e55',
        '#234629': '#17445b',
        '#2b4d2f': '#1d4b62',
        '#325435': '#235269',
        '#3a5c3b': '#285a70',
        '#426341': '#2e6178',
        '#4a6a47': '#33687f',
        '#52724c': '#397086',
        '#597952': '#3f778d',
        '#618058': '#447e94',
        '#69885e': '#4c879c',
        '#729163': '#5692a4',
        '#7b9968': '#609cac',
        '#84a26d': '#69a6b4',
        '#8dab72': '#73b1bc',
        '#95b377': '#7dbbc4',
        '#9ebc7c': '#87c6cc',
        '#a7c481': '#91d0d4',
        '#b0cd86': '#9bdadc',
        '#b4d08d': '#a3dee0',
        '#b8d196': '#aae0e2',
        '#bbd39e': '#b1e1e4',
        '#bed4a7': '#b9e3e7',
        '#c1d6af': '#c0e4e9',
        '#c4d7b8': '#c8e6eb',
        '#c8d8c0': '#cfe7ed',
        '#cbdac9': '#d7e9f0'
      }
    },
    {
      id: 'rose',
      name: '暮樱',
      main: '#6a263c',
      detail: '#ffbfad',
      colors: {
        '#25482e': '#6a263c',
        '#386448': '#8f4061',
        '#65845b': '#9b6678',
        '#214428': '#5f253c',
        '#04120d': '#1c0512',
        '#91aa84': '#d1a6b5',
        '#b2cf87': '#ffbfad',
        '#cedbd1': '#f7e5e0',
        '#354139': '#49323b',
        '#eff2ed': '#f9eded',
        '#f5f7ef': '#fff7f5',
        '#071810': '#240917',
        '#0b1d13': '#2b0c1c',
        '#0e2316': '#331020',
        '#112919': '#3b1425',
        '#152f1c': '#42172a',
        '#183420': '#4a1b2f',
        '#1b3a23': '#521f34',
        '#1f4026': '#592238',
        '#234629': '#61273e',
        '#2b4d2f': '#682e45',
        '#325435': '#6e364b',
        '#3a5c3b': '#753d52',
        '#426341': '#7c4559',
        '#4a6a47': '#834c60',
        '#52724c': '#8a5367',
        '#597952': '#915b6e',
        '#618058': '#986275',
        '#69885e': '#a16b7b',
        '#729163': '#ac7581',
        '#7b9968': '#b87f87',
        '#84a26d': '#c38a8d',
        '#8dab72': '#ce9493',
        '#95b377': '#da9e99',
        '#9ebc7c': '#e5a89f',
        '#a7c481': '#f1b2a5',
        '#b0cd86': '#fcbcab',
        '#b4d08d': '#fec2b1',
        '#b8d196': '#fdc7b7',
        '#bbd39e': '#fccbbd',
        '#bed4a7': '#fccfc3',
        '#c1d6af': '#fbd4c9',
        '#c4d7b8': '#fad8cf',
        '#c8d8c0': '#f9dcd4',
        '#cbdac9': '#f8e1da'
      }
    },
    {
      id: 'amber',
      name: '落日',
      main: '#74421b',
      detail: '#ffce7c',
      colors: {
        '#25482e': '#74421b',
        '#386448': '#93501b',
        '#65845b': '#936337',
        '#214428': '#67320e',
        '#04120d': '#201108',
        '#91aa84': '#c69f76',
        '#b2cf87': '#ffce7c',
        '#cedbd1': '#faeace',
        '#354139': '#4b3623',
        '#eff2ed': '#f7eedf',
        '#f5f7ef': '#fdf9f2',
        '#071810': '#281509',
        '#0b1d13': '#301909',
        '#0e2316': '#381c0a',
        '#112919': '#40200b',
        '#152f1c': '#49240b',
        '#183420': '#51280c',
        '#1b3a23': '#592b0d',
        '#1f4026': '#612f0d',
        '#234629': '#68330f',
        '#2b4d2f': '#6d3914',
        '#325435': '#723f19',
        '#3a5c3b': '#77441d',
        '#426341': '#7c4a22',
        '#4a6a47': '#814f27',
        '#52724c': '#86552b',
        '#597952': '#8b5b30',
        '#618058': '#906035',
        '#69885e': '#99693b',
        '#729163': '#a67543',
        '#7b9968': '#b2824b',
        '#84a26d': '#be8e53',
        '#8dab72': '#cb9a5a',
        '#95b377': '#d7a662',
        '#9ebc7c': '#e3b26a',
        '#a7c481': '#f0bf72',
        '#b0cd86': '#fccb7a',
        '#b4d08d': '#ffd083',
        '#b8d196': '#fed48c',
        '#bbd39e': '#fdd796',
        '#bed4a7': '#fdda9f',
        '#c1d6af': '#fcdda9',
        '#c4d7b8': '#fce0b2',
        '#c8d8c0': '#fbe4bb',
        '#cbdac9': '#fbe7c5'
      }
    },
    {
      id: 'haze',
      name: '暮霭',
      main: '#46356a',
      detail: '#e3bfed',
      colors: {
        '#25482e': '#46356a',
        '#386448': '#614e88',
        '#65845b': '#7767a1',
        '#214428': '#3f315c',
        '#04120d': '#140e29',
        '#91aa84': '#a9a0cf',
        '#b2cf87': '#e3bfed',
        '#cedbd1': '#e7ebfa',
        '#354139': '#3b3548',
        '#eff2ed': '#f1eef8',
        '#f5f7ef': '#f9f7fd',
        '#071810': '#19122f',
        '#0b1d13': '#1e1635',
        '#0e2316': '#231a3a',
        '#112919': '#281e40',
        '#152f1c': '#2d2246',
        '#183420': '#31264c',
        '#1b3a23': '#362a52',
        '#1f4026': '#3b2e58',
        '#234629': '#41335e',
        '#2b4d2f': '#473966',
        '#325435': '#4d3f6e',
        '#3a5c3b': '#544576',
        '#426341': '#5a4b7e',
        '#4a6a47': '#615185',
        '#52724c': '#67588d',
        '#597952': '#6d5e95',
        '#618058': '#74649d',
        '#69885e': '#7d6ca5',
        '#729163': '#8a76ae',
        '#7b9968': '#9680b7',
        '#84a26d': '#a28abf',
        '#8dab72': '#af94c8',
        '#95b377': '#bb9ed1',
        '#9ebc7c': '#c7a8d9',
        '#a7c481': '#d4b2e2',
        '#b0cd86': '#e0bceb',
        '#b4d08d': '#e3c3ee',
        '#b8d196': '#e4c8f0',
        '#bbd39e': '#e4cdf1',
        '#bed4a7': '#e5d2f3',
        '#c1d6af': '#e5d7f4',
        '#c4d7b8': '#e6dcf6',
        '#c8d8c0': '#e6e1f7',
        '#cbdac9': '#e7e6f9'
      }
    }
  ]
};

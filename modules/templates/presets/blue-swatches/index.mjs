// Promoted from reviewed user-blue-swatches; the ornament PNGs are unchanged.
// Size from the article container, not the surrounding editor viewport.
const innerRoles = {
  paragraph: ["p","font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;max-width:100%;padding:0;margin:0 auto 15px",["$text"],{}],
  paragraphLast: ["p","font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;max-width:100%;padding:0;margin:0 auto",["$text"],{}],
  h1: ["h1","box-sizing:border-box;max-width:100%;text-align:left;font-size:16px;line-height:1.55;color:#174669;overflow-wrap:anywhere;margin:13px 0 7px;font-weight:800",["$text"],{}],
  h2: ["h2","box-sizing:border-box;max-width:100%;text-align:left;font-size:16px;line-height:1.55;color:#174669;overflow-wrap:anywhere;margin:12px 0 6px",["$text"],{}],
  h3: ["h3","box-sizing:border-box;max-width:100%;text-align:left;font-size:16px;line-height:1.55;color:#174669;overflow-wrap:anywhere;margin:21px auto 9px;padding:1px 0 1px 9px;border-left:3px solid #228da6",["$text"],{}],
  h4: ["h4","box-sizing:border-box;max-width:100%;text-align:left;font-size:16px;line-height:1.55;color:#174669;overflow-wrap:anywhere;margin:21px auto 8px;max-width:496px;font-size:14px;letter-spacing:.4px",["$text"],{}],
  image: ["img","display:block;width:98%;max-width:520px;box-sizing:border-box;height:auto;margin:19px auto 16px;border-style:solid;border-color:var(--weui-BG-2,#fffefb);border-width:15px 17px 35px;border-image:url(@asset:paper) 29 29 35 29 stretch",[],{"src":"$image"}],
  divider: ["section","height:10px;width:40px;line-height:0;margin:28px auto 30px",[["img","display:block;width:100%;height:auto",[],{"data-decorative":"true","aria-hidden":"true","src":"@asset:dots"}]],{"data-decorative":"true","aria-hidden":"true"}],
  list: ["section","max-width:512px;box-sizing:border-box;margin:10px auto 19px;padding:0 5px",["$children"],{}],
  steps: ["section","max-width:512px;box-sizing:border-box;margin:10px auto 19px;padding:0 5px",["$children"],{}],
  listItem: ["section","display:flex;align-items:flex-start;gap:9px;font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;margin:0 0 5px",[["span","flex:none;width:7px;height:7px;border-radius:50%;background-color:#1a718a;margin:11px 6px 0 5px",[],{"data-decorative":"true","aria-hidden":"true"}],["span","flex:1;min-width:0",["$text"],{}]],{}],
  listItemLast: ["section","display:flex;align-items:flex-start;gap:9px;font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;margin:0",[["span","flex:none;width:7px;height:7px;border-radius:50%;background-color:#1a718a;margin:11px 6px 0 5px",[],{"data-decorative":"true","aria-hidden":"true"}],["span","flex:1;min-width:0",["$text"],{}]],{}],
  stepsItem: ["section","display:flex;align-items:flex-start;gap:9px;font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;margin:0 0 5px",[["span","flex:none;min-width:22px;margin-top:4px;padding:0 2px;border-radius:50%;box-sizing:border-box;background-color:#225d87;color:#ffffff;text-align:center;font-size:12px;line-height:22px;font-weight:700",["$itemNumber"],{"data-decorative":"true","aria-hidden":"true"}],["span","flex:1;min-width:0",["$text"],{}]],{}],
  stepsItemLast: ["section","display:flex;align-items:flex-start;gap:9px;font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;margin:0",[["span","flex:none;min-width:22px;margin-top:4px;padding:0 2px;border-radius:50%;box-sizing:border-box;background-color:#225d87;color:#ffffff;text-align:center;font-size:12px;line-height:22px;font-weight:700",["$itemNumber"],{"data-decorative":"true","aria-hidden":"true"}],["span","flex:1;min-width:0",["$text"],{}]],{}],
};

export default {
  id: 'blue-swatches',
  name: "蓝调色卡",
  category: 'original',
  description: "刷纹天蓝作底，叠色卡、白字手写题、拍立得纸框与蓝绿笔刷标签。",
  suitableFor: ["摄影随笔","城市漫游","视觉活动"],
  // WeChat retained only the first image of a comma-separated background. Keep
  // the repeated paper and the single header on separate faces of the same panel.
  layout: {pageMargin: 0, panel: {beforeHeading: true, includeHeading: true, splitH2: false, entire: true, frames: [
    ['section', 'display:flow-root;background-color:#9bc7ed;background-image:url(@asset:bristle);background-repeat:repeat;background-position:center top;background-size:490px 625px'],
    ['section', 'box-sizing:border-box;display:flow-root;padding:clamp(124px,44%,193px) clamp(15px,5%,32px) 36px;background-image:url(@asset:swatches);background-repeat:no-repeat;background-position:center 10px;background-size:min(94%,374px) auto'],
  ]}},
  tokens: {
    outer: "box-sizing:border-box;container-type:inline-size;font-family:\"PingFang SC\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:15px;line-height:1.95;color:#153850;background-color:#9bc7ed;overflow-wrap:anywhere",
    numbered: [2],
    inline: {"strong":"font-weight:750;color:#123f69;background-color:var(--weui-BG-3,#d2f0f3);border-radius:3px;padding:0 3px;box-decoration-break:clone;-webkit-box-decoration-break:clone","headingStrong":"color:inherit;background-color:transparent;padding:0;font-weight:inherit","em":"font-style:italic","link":"color:#13466b;font-weight:650;text-decoration:underline;text-underline-offset:2px","code":"font-family:monospace;font-size:.9em;color:#153850;background-color:var(--weui-BG-2,#f6fcff);padding:1px 4px;border-radius:4px"},
    blocks: {"caption":"display:table;position:relative;max-width:85%;box-sizing:border-box;margin:-43px max(15px,calc(50% - 244px)) 29px auto;padding:2px 11px;background-color:#087687;border-radius:5px 3px;color:#ffffff;font-size:12px;font-weight:650;line-height:1.5;text-align:center","codeBlock":"box-sizing:border-box;max-width:512px;margin:10px auto 23px;background-color:var(--weui-BG-2,#f6fcff);color:#153850;font-size:13px;line-height:1.8;border-radius:6px;border-left:3px solid #2d91ac;overflow-wrap:anywhere","table":"box-sizing:border-box;max-width:512px;margin:14px auto 23px;background-color:var(--weui-BG-2,#f6fcff);color:#153850;table-layout:fixed;font-size:13px;line-height:1.65","tableCell":"border:1px solid #7cabc6;padding:6px;overflow-wrap:anywhere","tableHeader":"background-color:var(--weui-BG-3,#c9eaf5);color:#164863;font-weight:700"},
    containers: {"quote":[["section","max-width:512px;box-sizing:border-box;margin:20px auto 24px;padding:18px 20px;background-color:var(--weui-BG-2,#f6fcff);border-radius:11px;box-shadow:0 2px 0 rgba(46,119,167,.17);border-left:3px solid #439abd",["$children"],{}],null],"card":[["section","max-width:512px;box-sizing:border-box;margin:28px auto 24px;padding:20px 20px 16px;background-color:var(--weui-BG-2,#f6fcff);border-radius:13px;text-align:center",[["span","display:block;width:74px;height:12px;margin:-25px 1px 15px auto;background-image:url(@asset:tealStroke);background-repeat:no-repeat;background-position:center;background-size:100% 100%;transform:rotate(4deg)",[],{"data-decorative":"true","aria-hidden":"true"}],["section","text-align:left",["$children"],{}]],{}],null]},
    roles: {
      main: {
        paragraph: ["p","font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;max-width:512px;box-sizing:border-box;padding:0 6px;margin:0 auto 15px",["$text"],{}],
        paragraphLast: ["p","font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;max-width:512px;box-sizing:border-box;padding:0 6px;margin:0 auto 0;padding-top:14px;border-top:1px solid rgba(34,94,138,.30)",["$text"],{}],
        // Left inset balances the right inset (4), camera column (48) and gutter (4).
        h1: ["section","display:flex;align-items:flex-start;text-align:center;box-sizing:border-box;width:100%;width:min(100%,424px);max-width:424px;margin:36px auto 12px;padding:17px 4px 19px 56px;background-image:url(@asset:titleWash);background-repeat:no-repeat;background-position:center;background-size:100% 100%",[["h1","display:block;flex:1;min-width:0;margin:0;text-align:center;color:#ffffff;font-family:\"Kaiti SC\",STKaiti,KaiTi,\"Songti SC\",\"Noto Serif SC\",serif;font-size:28px;font-size:clamp(24px,7.6cqw,35px);font-weight:900;line-height:1.13;letter-spacing:.005em;overflow-wrap:anywhere;text-wrap:balance;transform:rotate(-1.35deg);text-shadow:0 1px 1px #1d5b83,0 1px 5px rgba(32,90,135,.77),0 0 10px rgba(32,90,135,.48);-webkit-text-stroke:.43px",["$text"],{}],["section","width:48px;flex:none;margin:0 0 0 4px;line-height:0",[["img","display:block;width:48px;max-width:100%;height:auto",[],{"data-decorative":"true","aria-hidden":"true","src":"@asset:sticker"}]],{"data-decorative":"true","aria-hidden":"true"}]],{}],
        h2: ["section","max-width:512px;box-sizing:border-box;text-align:center;margin:19px auto 14px",[["h2","display:table;max-width:100%;box-sizing:border-box;margin:0 auto;padding:5px 16px;background-image:url(@asset:blueStroke);background-repeat:no-repeat;background-position:center;background-size:100% 100%;color:#ffffff;overflow-wrap:anywhere;font-size:16px;font-weight:750;line-height:1.55;letter-spacing:.45px",["$text"],{}]],{}],
        h2Cycle: [["section","max-width:512px;box-sizing:border-box;text-align:center;margin:19px auto 14px",[["h2","display:table;max-width:100%;box-sizing:border-box;margin:0 auto;padding:5px 16px;background-image:url(@asset:blueStroke);background-repeat:no-repeat;background-position:center;background-size:100% 100%;color:#ffffff;overflow-wrap:anywhere;font-size:16px;font-weight:750;line-height:1.55;letter-spacing:.45px",["$text"],{}]],{}],["section","max-width:512px;box-sizing:border-box;text-align:center;margin:19px auto 14px",[["h2","display:table;max-width:100%;box-sizing:border-box;margin:0 auto;padding:5px 16px;background-image:url(@asset:tealStroke);background-repeat:no-repeat;background-position:center;background-size:100% 100%;color:#ffffff;overflow-wrap:anywhere;font-size:16px;font-weight:750;line-height:1.55;letter-spacing:.45px",["$text"],{}]],{}]],
        h3: ["h3","box-sizing:border-box;max-width:100%;text-align:left;font-size:16px;line-height:1.55;color:#174669;overflow-wrap:anywhere;margin:21px auto 9px;max-width:496px;padding:1px 0 1px 9px;border-left:3px solid #228da6",["$text"],{}],
        h4: ["h4","box-sizing:border-box;max-width:100%;text-align:left;font-size:16px;line-height:1.55;color:#174669;overflow-wrap:anywhere;margin:21px auto 8px;max-width:496px;font-size:14px;letter-spacing:.4px",["$text"],{}],
        image: ["img","display:block;width:98%;max-width:520px;box-sizing:border-box;height:auto;margin:19px auto 16px;border-style:solid;border-color:var(--weui-BG-2,#fffefb);border-width:15px 17px 35px;border-image:url(@asset:paper) 29 29 35 29 stretch",[],{"src":"$image"}],
        divider: ["section","height:10px;width:40px;line-height:0;margin:28px auto 30px",[["img","display:block;width:100%;height:auto",[],{"data-decorative":"true","aria-hidden":"true","src":"@asset:dots"}]],{"data-decorative":"true","aria-hidden":"true"}],
        list: ["section","max-width:512px;box-sizing:border-box;margin:10px auto 19px;padding:0 5px",["$children"],{}],
        steps: ["section","max-width:512px;box-sizing:border-box;margin:10px auto 19px;padding:0 5px",["$children"],{}],
        listItem: ["section","display:flex;align-items:flex-start;gap:9px;font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;margin:0 0 5px",[["span","flex:none;width:7px;height:7px;border-radius:50%;background-color:#1a718a;margin:11px 6px 0 5px",[],{"data-decorative":"true","aria-hidden":"true"}],["span","flex:1;min-width:0",["$text"],{}]],{}],
        listItemLast: ["section","display:flex;align-items:flex-start;gap:9px;font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;margin:0",[["span","flex:none;width:7px;height:7px;border-radius:50%;background-color:#1a718a;margin:11px 6px 0 5px",[],{"data-decorative":"true","aria-hidden":"true"}],["span","flex:1;min-width:0",["$text"],{}]],{}],
        stepsItem: ["section","display:flex;align-items:flex-start;gap:9px;font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;margin:0 0 5px",[["span","flex:none;min-width:22px;margin-top:4px;padding:0 2px;border-radius:50%;box-sizing:border-box;background-color:#225d87;color:#ffffff;text-align:center;font-size:12px;line-height:22px;font-weight:700",["$itemNumber"],{"data-decorative":"true","aria-hidden":"true"}],["span","flex:1;min-width:0",["$text"],{}]],{}],
        stepsItemLast: ["section","display:flex;align-items:flex-start;gap:9px;font-size:15px;line-height:1.95;letter-spacing:.25px;overflow-wrap:anywhere;text-align:left;margin:0",[["span","flex:none;min-width:22px;margin-top:4px;padding:0 2px;border-radius:50%;box-sizing:border-box;background-color:#225d87;color:#ffffff;text-align:center;font-size:12px;line-height:22px;font-weight:700",["$itemNumber"],{"data-decorative":"true","aria-hidden":"true"}],["span","flex:1;min-width:0",["$text"],{}]],{}],
      },
      quote: innerRoles,
      card: innerRoles,
      quotedCard: innerRoles,
    },
  },
  provenance: { assets: {
    bristle: {"path":"assets/bristle.png","hash":"sha256-57b1b5b7900659459f4a45045444cafe808569d6a1f14a83b2ee2cc752a2399c"},
    swatches: {"path":"assets/swatches.png","hash":"sha256-0ee790140a9bc97e7158c553d6afb10d42d49216a4958acb4d803d33bbf760e9"},
    titleWash: {"path":"assets/titleWash.png","hash":"sha256-3c0a6165216cbb79660c522b73170a5d9c9bfcb59936f3ec36d10b9024eb6532"},
    sticker: {"path":"assets/sticker.png","hash":"sha256-a495b0bccde46715080fd4c6e1999861e26235a05a7844c700963a56af8991df"},
    blueStroke: {"path":"assets/blueStroke.png","hash":"sha256-3b81ad9ca11c17019bf4d006e841c39ebdc5c6c2c9058b1905f409dfa6083578"},
    tealStroke: {"path":"assets/tealStroke.png","hash":"sha256-dbf9777732646615a9a4e386be6fef169c65e19d4424814f992c01965ab83cab"},
    paper: {"path":"assets/paper.png","hash":"sha256-fc57296e1e356069516222e4bc8e832c26488281b190dcfc4911d84cca1eaf26"},
    dots: {"path":"assets/dots.png","hash":"sha256-95aca58ddb9cb11b63de93e2bb2c8e12ce240d0b8e9d7632394e63cf003b9e79"},
  } },
  capabilities: ['fontSize', 'color', 'borderColor', 'borderWidth', 'pageMargin', 'card', 'butterfly', 'table'],
};

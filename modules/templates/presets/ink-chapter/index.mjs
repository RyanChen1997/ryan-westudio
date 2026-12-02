// Promoted from the reviewed personal preset. Its visual rules are unchanged.
const main = {
  paragraph: ["p", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;margin:0 0 24px;font-weight:300", ["$text"], {}],
  paragraphLast: ["p", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;margin:0;font-weight:300", ["$text"], {}],
  h1: ["section", "margin:52px 0 24px;text-align:right", [
    ["span", "display:block;width:112px;max-width:100%;margin:0 0 16px auto;border-top:3px solid #333333", [], {"data-decorative":"true","aria-hidden":"true"}],
    ["span", "display:block;width:max-content;max-width:100%;margin:0 1px 0 auto;font-family:\"Times New Roman\",Times,serif;font-size:70px;line-height:72px;font-style:italic;font-weight:400;font-variant-numeric:lining-nums;letter-spacing:-2px;color:#333333;transform:translateY(5px) scale(1.42,1);transform-origin:right center;white-space:nowrap", ["$chapterNumber:2"], {"data-decorative":"true","aria-hidden":"true"}],
    ["p", "margin:0;font-size:24px;line-height:1.36;font-weight:700;letter-spacing:0;text-align:right;color:#191919;text-indent:0;overflow-wrap:anywhere;text-wrap:balance", ["$text"], {}],
  ], {}],
  h2: ["section", "margin:22px 0 12px", [
    ["p", "margin:0;font-size:18px;line-height:1.36;font-weight:700;letter-spacing:.5px;text-align:left;color:#191919;text-indent:0;overflow-wrap:anywhere", ["$text"], {}],
  ], {}],
  h3: ["section", "margin:22px 0 12px", [
    ["p", "margin:0;font-size:17px;line-height:1.36;font-weight:700;letter-spacing:.5px;text-align:left;color:#191919;text-indent:0;overflow-wrap:anywhere", ["$text"], {}],
  ], {}],
  h4: ["section", "margin:22px 0 12px", [
    ["p", "margin:0;font-size:16px;line-height:1.36;font-weight:700;letter-spacing:.5px;text-align:left;color:#191919;text-indent:0;overflow-wrap:anywhere", ["$text"], {}],
  ], {}],
  image: ["img", "display:block;width:78%;max-width:420px;height:auto;margin:18px auto", [], {"src":"$image"}],
  divider: ["section", "display:flex;align-items:center;gap:48px;width:100%;margin:34px 0 12px", [
    ["span", "display:block;flex:1;border-top:2.5px solid #333333", [], {"data-decorative":"true","aria-hidden":"true"}],
    ["span", "display:block;flex:1;border-top:2.5px solid #333333", [], {"data-decorative":"true","aria-hidden":"true"}],
  ], {"data-decorative":"true","aria-hidden":"true"}],
  list: ["section", "margin:0 0 24px", ["$children"], {}],
  steps: ["section", "margin:0 0 24px", ["$children"], {}],
  listItem: ["section", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;display:flex;align-items:baseline;margin:0 0 10px;font-weight:300", [
    ["span", "min-width:24px;flex:none;color:#4e4e4e;letter-spacing:0;text-align:left", ["•"], {"data-decorative":"true","aria-hidden":"true"}],
    ["span", "display:block;flex:1;min-width:0", ["$text"], {}],
  ], {}],
  listItemLast: ["section", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;display:flex;align-items:baseline;margin:0 0 0px;font-weight:300", [
    ["span", "min-width:24px;flex:none;color:#4e4e4e;letter-spacing:0;text-align:left", ["•"], {"data-decorative":"true","aria-hidden":"true"}],
    ["span", "display:block;flex:1;min-width:0", ["$text"], {}],
  ], {}],
  stepsItem: ["section", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;display:flex;align-items:baseline;margin:0 0 10px;font-weight:300", [
    ["span", "min-width:24px;flex:none;color:#4e4e4e;letter-spacing:0;text-align:left", ["$itemNumber","."], {"data-decorative":"true","aria-hidden":"true"}],
    ["span", "display:block;flex:1;min-width:0", ["$text"], {}],
  ], {}],
  stepsItemLast: ["section", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;display:flex;align-items:baseline;margin:0 0 0px;font-weight:300", [
    ["span", "min-width:24px;flex:none;color:#4e4e4e;letter-spacing:0;text-align:left", ["$itemNumber","."], {"data-decorative":"true","aria-hidden":"true"}],
    ["span", "display:block;flex:1;min-width:0", ["$text"], {}],
  ], {}],
};

const quote = {
  ...main,
  paragraph: ["p", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;margin:0 0 12px;font-weight:300", ["$text"], {}],
  h1: ["section", "margin:22px 0 12px", [
    ["p", "margin:0;font-size:19px;line-height:1.36;font-weight:700;letter-spacing:.5px;text-align:left;color:#191919;text-indent:0;overflow-wrap:anywhere", ["$text"], {}],
  ], {}],
};

const card = {
  ...main,
  paragraph: ["p", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;font-size:15px;font-weight:700;margin:0 0 12px", ["$text"], {}],
  paragraphLast: ["p", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;font-size:15px;font-weight:700;margin:0", ["$text"], {}],
  h1: ["section", "margin:22px 0 12px", [
    ["p", "margin:0;font-size:19px;line-height:1.36;font-weight:700;letter-spacing:.5px;text-align:left;color:#191919;text-indent:0;overflow-wrap:anywhere", ["$text"], {}],
  ], {}],
};

const quotedCard = {
  ...main,
  paragraph: ["p", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;font-size:15px;font-weight:700;margin:0 0 12px", ["$text"], {}],
  paragraphLast: ["p", "font-family:\"Optima\",\"PingFang TC\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei Light\",\"Microsoft YaHei\",system-ui,sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;font-size:15px;font-weight:700;margin:0", ["$text"], {}],
  h1: ["section", "margin:22px 0 12px", [
    ["p", "margin:0;font-size:19px;line-height:1.36;font-weight:700;letter-spacing:.5px;text-align:left;color:#191919;text-indent:0;overflow-wrap:anywhere", ["$text"], {}],
  ], {}],
};

export default {
  id: 'ink-chapter',
  name: "斜号黑白",
  category: 'original',
  description: "右侧墨线、大号斜体章号、粗体章题和宽字距正文，适合分章长文。",
  suitableFor: ["深度长文","访谈与随笔","分章教程"],
  layout: {"pageMargin":28,"panel":null},
  tokens: {
    outer: "font-family:system-ui,-apple-system,BlinkMacSystemFont,\"PingFang SC\",\"Microsoft YaHei\",sans-serif;font-size:16px;line-height:30.8px;letter-spacing:2px;color:#191919;text-indent:0;text-align:justify;overflow-wrap:anywhere;font-weight:400;box-sizing:border-box;padding-top:12px;padding-bottom:24px;background-color:var(--weui-BG-1,#ffffff)",
    inline: {"strong":"font-weight:700","headingStrong":"font-weight:700","em":"font-style:italic","link":"color:#3f6089;text-decoration:underline"},
    numbered: [1],
    containers: {"quote":[["section","margin:0 0 24px;padding-left:13px;border-left:2px solid #777777",["$children"],{}],null],"card":[["section","margin:0 0 24px",["$children"],{}],null]},
    roles: { main, quote, card, quotedCard },
    blocks: {"caption":"margin:6px 0 20px;color:#676767;font-size:13px;line-height:1.6;letter-spacing:.5px"},
  },
  capabilities: ['fontSize', 'color', 'borderColor', 'borderWidth', 'pageMargin', 'card', 'butterfly', 'table'],
  provenance: {"reference":"https://mp.weixin.qq.com/s/-SPwxM6TV2MVqwyaIfTQOA","assets":{}},
};

// MarkGoong에 추가: 우클릭 메뉴 · 툴바 버튼 · 단축키(Alt+Shift+M)
// 누르면 MarkGoong을 작은 창으로 열고, 주소와 제목이 채워진 추가 창을 띄움. 저장하면 창이 저절로 닫힘.
const APP = "https://byone8.github.io/markgoong/MarkGoong.html";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "page", title: "이 페이지를 MarkGoong에 추가", contexts: ["page", "frame", "selection", "image", "video", "audio"] });
    chrome.contextMenus.create({ id: "link", title: "이 링크를 MarkGoong에 추가", contexts: ["link"] });
  });
});

function openAdd(url, title) {
  if (!/^https?:\/\//i.test(url || "")) return; // chrome:// 같은 내부 페이지는 추가할 수 없음
  chrome.windows.create({
    url: `${APP}?popup=1&add=${encodeURIComponent(url)}&title=${encodeURIComponent(title || "")}`,
    type: "popup", width: 520, height: 780, focused: true
  });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "link") openAdd(info.linkUrl, info.selectionText || "");
  else openAdd(info.pageUrl || tab?.url, tab?.title);
});
chrome.action.onClicked.addListener((tab) => openAdd(tab.url, tab.title));

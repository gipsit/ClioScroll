"use strict";
importScripts("history-core.js?v=7");

let received;
function receiveHistory(id, version, pack) {
  received = { id, version, pack };
}
function loadTile(id, version) {
  received = null;
  importScripts("history/" + id + ".js?v=" + version);
  if (received?.id !== id || received.version !== version) throw Error("History tile unavailable");
  return received.pack;
}
onmessage = async ({ data }) => {
  const { x, z, index } = data;
  const rows = await pointIndex.query(index, x, z, loadTile,
    (completed, total) => postMessage({ completed, total }));
  postMessage({ rows });
};

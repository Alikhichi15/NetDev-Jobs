// Keep this Apps Script project private. Set NETDEV_TOKEN in Script properties.
function installNetDev() {
  checkNetDev();
  const old = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'checkNetDev');
  ScriptApp.newTrigger('checkNetDev').timeBased().everyMinutes(10).create();
  old.forEach(t => ScriptApp.deleteTrigger(t));
}

function checkNetDev() {
  const token = PropertiesService.getScriptProperties().getProperty('NETDEV_TOKEN');
  if (!token) throw Error('Set NETDEV_TOKEN in Project Settings before installing.');
  const now = Date.now();
  const boundary = Math.floor((now - 3360000) / 3600000) * 3600000 + 3360000;
  try {
    const feed = UrlFetchApp.fetch('https://alikhichi15.github.io/NetDev-Jobs/jobs.json', {
      headers: {'Cache-Control':'no-cache'}
    });
    const updated = JSON.parse(feed.getContentText()).updated;
    if (Number.isFinite(updated) && updated >= boundary && updated <= now) {
      console.log('Already published for this hour.');
      return;
    }
  } catch (error) {
    console.warn('Feed unavailable. GitHub will double-check before importing.');
  }
  const response = UrlFetchApp.fetch('https://api.github.com/repos/Alikhichi15/NetDev-Jobs/actions/workflows/jobs.yml/dispatches', {
    method:'post', contentType:'application/json', followRedirects:false, muteHttpExceptions:true,
    headers:{Authorization:'Bearer ' + token.trim(), Accept:'application/vnd.github+json'},
    payload: JSON.stringify({ref:'main',inputs:{backup:true}})
  });
  const status = response.getResponseCode();
  if (status < 200 || status >= 300) throw Error('GitHub dispatch failed with HTTP ' + status + '. Check token expiry and repository Actions write access.');
  console.log('Requested hourly update. Check GitHub Actions for completion.');
}

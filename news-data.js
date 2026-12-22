// 由 SQLite 資料庫（news.sql）讀取並組回頁面需要的資料結構
async function loadNewsData(){
  const SQL=await initSqlJs({locateFile:f=>'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/'+f});
  const dump=await (await fetch('news.sql',{cache:'no-store'})).text();
  const db=new SQL.Database();db.exec(dump);
  const rows=q=>{const r=db.exec(q);if(!r.length)return[];const{columns,values}=r[0];return values.map(v=>Object.fromEntries(columns.map((c,i)=>[c,v[i]])))};
  const meta=Object.fromEntries(rows('SELECT key,value FROM meta').map(r=>[r.key,r.value]));
  const data=JSON.parse(meta.extra||'{}');data.updated_at=meta.updated_at;data.days=[];
  for(const day of rows('SELECT * FROM days ORDER BY date DESC')){
    const items=[];
    for(const it of rows(`SELECT * FROM items WHERE date='${day.date}' ORDER BY rank`)){
      const o={rank:it.rank,headline:it.headline,summary:it.summary,source:it.source,url:it.url,event_type:it.event_type,region:it.region,thread:it.thread,impact_score:it.impact_score,impact_reason:it.impact_reason};
      for(const kind of['tags','sectors','keywords','impact','entities'])o[kind]=rows(`SELECT value FROM item_tags WHERE item_id=${it.id} AND kind='${kind}'`).map(r=>r.value);
      o.metrics=rows(`SELECT name,value,unit FROM item_metrics WHERE item_id=${it.id}`);
      items.push(o);
    }
    data.days.push({date:day.date,conclusion:day.conclusion,items});
  }
  db.close();return data;
}

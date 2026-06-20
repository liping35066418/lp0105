const express = require('express');
const path = require('path');

const app = express();
const PORT = 3871;

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`可视化配置页面服务已启动: http://localhost:${PORT}`);
  console.log(`后端测算服务地址: http://localhost:8875`);
});

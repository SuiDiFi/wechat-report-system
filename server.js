const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const db = require('./db');
const { 
  initDatabase, 
  verifyActivationCode, 
  useActivationCode, 
  createTask, 
  updateTaskStatus,
  getTaskStats,
  getAllActivationCodes,
  createActivationCode,
  updateActivationCodeStatus,
  getSystemStats
} = db;

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: '未提供认证令牌' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: '无效的认证令牌' });
    }
    req.user = user;
    next();
  });
}

function generateRandomCode(length = 16) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.post('/api/verify-code', async (req, res) => {
  try {
    const { code } = req.body;
    
    if (!code) {
      return res.status(400).json({ error: '请输入激活码' });
    }

    const result = await verifyActivationCode(code);
    
    if (!result.valid) {
      return res.status(400).json({ error: result.message });
    }

    const stats = await getTaskStats(result.activation.id);
    
    res.json({
      valid: true,
      codeId: result.activation.id,
      remainingUses: result.activation.max_uses - result.activation.used_count,
      totalTasks: stats.total_tasks || 0,
      completedTasks: stats.completed_tasks || 0,
      totalSuccess: stats.total_success || 0,
      totalFail: stats.total_fail || 0
    });
  } catch (error) {
    console.error('验证激活码失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.post('/api/start-task', async (req, res) => {
  try {
    const { target, reportType, accountCount, codeId } = req.body;

    if (!target || !reportType || !accountCount || !codeId) {
      return res.status(400).json({ error: '缺少必要参数' });
    }

    const taskId = await createTask({
      target,
      reportType,
      accountCount,
      codeId
    });

    await useActivationCode(codeId);

    res.json({
      success: true,
      taskId,
      message: '任务已创建'
    });
  } catch (error) {
    console.error('启动任务失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.post('/api/update-task', async (req, res) => {
  try {
    const { taskId, status, successCount, failCount } = req.body;

    if (!taskId || !status) {
      return res.status(400).json({ error: '缺少必要参数' });
    }

    await updateTaskStatus(taskId, status, successCount, failCount);

    res.json({ success: true });
  } catch (error) {
    console.error('更新任务状态失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.post('/api/admin/login', async (req, res) => {
  try {
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ error: '请输入密码（至少6位）' });
    }

    const [rows] = await db.pool.execute(
      'SELECT password FROM users WHERE username = ? AND role = ?',
      ['admin', 'admin']
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: '管理员账户不存在' });
    }

    const isMatch = await bcrypt.compare(password, rows[0].password);
    
    if (!isMatch) {
      return res.status(401).json({ error: '密码错误' });
    }

    const token = jwt.sign(
      { username: 'admin', role: 'admin' },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      success: true,
      token,
      username: 'admin'
    });
  } catch (error) {
    console.error('管理员登录失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.get('/api/admin/stats', authenticateToken, async (req, res) => {
  try {
    const stats = await getSystemStats();
    res.json(stats);
  } catch (error) {
    console.error('获取统计信息失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.get('/api/admin/codes', authenticateToken, async (req, res) => {
  try {
    const codes = await getAllActivationCodes();
    res.json(codes);
  } catch (error) {
    console.error('获取激活码列表失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.post('/api/admin/codes', authenticateToken, async (req, res) => {
  try {
    const { count, maxUses, expiresAt } = req.body;

    if (!count || !maxUses) {
      return res.status(400).json({ error: '缺少必要参数' });
    }

    const codes = [];
    for (let i = 0; i < count; i++) {
      const code = generateRandomCode();
      const codeId = await createActivationCode({
        code,
        maxUses,
        createdBy: 1,
        expiresAt: expiresAt || null
      });
      codes.push({ id: codeId, code, maxUses });
    }

    res.json({
      success: true,
      codes,
      message: `成功生成 ${count} 个激活码`
    });
  } catch (error) {
    console.error('生成激活码失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.patch('/api/admin/codes/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: '缺少状态参数' });
    }

    await updateActivationCodeStatus(id, status);

    res.json({ success: true });
  } catch (error) {
    console.error('更新激活码状态失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ error: '服务器内部错误' });
});

async function startServer() {
  try {
    console.log('正在初始化数据库...');
    await initDatabase();
    
    app.listen(PORT, () => {
      console.log(`✓ 服务器已启动: http://localhost:${PORT}`);
      console.log(`✓ 管理后台: http://localhost:${PORT}/admin`);
      console.log(`✓ 演示激活码: ${process.env.DEMO_CODE}`);
    });
  } catch (error) {
    console.error('✗ 服务器启动失败:', error);
    process.exit(1);
  }
}

startServer();
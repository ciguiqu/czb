/**
 * 一键启动：Next.js dev server + ngrok 公网隧道
 * 用法：npm run public  或  node start.js
 *
 * 自动：
 *  - 清理 3000 端口僵尸进程
 *  - 启动 Next.js（强制 3000）
 *  - 启动 ngrok
 *  - 打印公网地址
 *  - Ctrl+C 同时杀掉所有子进程
 */
const { spawn, execSync } = require("child_process");
const http = require("http");
const os = require("os");

const NGROK_PATH = "D:\\ngrok\\ngrok.exe";
const PORT = 3000;

function getLanIP() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return "127.0.0.1";
}

/** 杀掉占用指定端口的进程（Windows） */
function killPort(port) {
  try {
    const out = execSync(`netstat -ano | findstr ":${port}.*LISTENING"`, {
      encoding: "utf8",
    });
    const pids = new Set();
    for (const line of out.split("\n")) {
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (pid && pid !== "0") pids.add(pid);
    }
    for (const pid of pids) {
      try {
        execSync(`taskkill /PID ${pid} /F`, { stdio: "ignore" });
        console.log(`  🧹 清理僵尸进程 PID ${pid}`);
      } catch {}
    }
    if (pids.size > 0) {
      // 等待端口释放
      execSync("ping 127.0.0.1 -n 2 >nul");
    }
  } catch {
    // 端口本来就空闲
  }
}

function fetchNgrokUrl() {
  return new Promise((resolve) => {
    const tryOnce = (attempt) => {
      http
        .get("http://127.0.0.1:4040/api/tunnels", (res) => {
          let data = "";
          res.on("data", (c) => (data += c));
          res.on("end", () => {
            try {
              const j = JSON.parse(data);
              const pub = j.tunnels?.find((t) => t.public_url.startsWith("https"));
              if (pub) resolve(pub.public_url);
              else if (attempt < 30) setTimeout(() => tryOnce(attempt + 1), 500);
              else resolve(null);
            } catch {
              if (attempt < 30) setTimeout(() => tryOnce(attempt + 1), 500);
              else resolve(null);
            }
          });
        })
        .on("error", () => {
          if (attempt < 30) setTimeout(() => tryOnce(attempt + 1), 500);
          else resolve(null);
        });
    };
    tryOnce(0);
  });
}

(async () => {
  const lanIP = getLanIP();

  console.log("");
  console.log("=".repeat(52));
  console.log("  🚀  智媒工坊 - 一键启动");
  console.log("=".repeat(52));

  // 0. 清理端口
  console.log("\n[0/3] 检查 3000 端口 ...");
  killPort(PORT);

  // 1. 启动 Next.js，强制用 3000 端口
  console.log("[1/3] 启动 Next.js dev server ...");
  const next = spawn("npm", ["run", "dev", "--", "-p", String(PORT)], {
    shell: true,
    cwd: process.cwd(),
    stdio: ["inherit", "pipe", "inherit"],
  });
  next.stdout.on("data", (d) => process.stdout.write(d));

  // 轮询检测 3000 端口是否起来，最多等 30 秒
  await new Promise((resolve) => {
    const tryPing = (attempt) => {
      const req = http.get(`http://127.0.0.1:${PORT}`, (res) => {
        resolve();
      });
      req.on("error", () => {
        if (attempt < 60) setTimeout(() => tryPing(attempt + 1), 500);
        else resolve();  // 超时也继续，启动 ngrok
      });
      req.end();
    };
    tryPing(0);
  });

  // 2. 启动 ngrok
  console.log("\n[2/3] 启动 ngrok 公网隧道 ...");
  const ngrok = spawn(NGROK_PATH, ["http", String(PORT), "--log=stdout"], {
    shell: true,
    cwd: process.cwd(),
    stdio: ["inherit", "pipe", "inherit"],
  });

  // 3. 拿公网 URL
  const pub = await fetchNgrokUrl();

  console.log("\n" + "=".repeat(52));
  console.log("  ✅  全部就绪！访问地址：");
  console.log("=".repeat(52));
  console.log(`  📍 本机：        http://localhost:${PORT}`);
  console.log(`  📱 局域网手机：  http://${lanIP}:${PORT}`);
  if (pub) console.log(`  🌐 公网（任意设备）：${pub}`);
  else console.log(`  🌐 公网：        查看 ngrok 日志中的 https://xxx.ngrok-free.dev`);
  console.log("=".repeat(52));
  console.log("  ⏹  按 Ctrl+C 停止所有服务\n");

  // Ctrl+C 同时杀掉所有子进程
  const cleanup = () => {
    try { next.kill("SIGKILL"); } catch {}
    try { ngrok.kill("SIGKILL"); } catch {}
    process.exit(0);
  };
  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);
})();

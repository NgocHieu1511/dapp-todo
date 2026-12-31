# Todo List DApp – Decentralized Task Management

Ứng dụng quản lý công việc phi tập trung (Decentralized Todo List) được xây dựng trên nền tảng Ethereum Blockchain, sử dụng Solidity để phát triển Smart Contract và React để xây dựng giao diện người dùng.

Dự án cho phép người dùng quản lý danh sách công việc thông qua ví MetaMask. Các thao tác thay đổi dữ liệu được thực hiện thông qua giao dịch trên Blockchain, đảm bảo tính minh bạch và khả năng xác minh.

---

## 1. Giới thiệu dự án

**Todo List DApp** là ứng dụng Todo List phi tập trung (Decentralized Application), cho phép người dùng quản lý công việc cá nhân mà không cần phụ thuộc vào máy chủ backend tập trung.

Thay vì lưu trữ dữ liệu trong cơ sở dữ liệu truyền thống như MySQL hoặc MongoDB, ứng dụng sử dụng Smart Contract triển khai trên Ethereum Blockchain để xử lý và lưu trữ dữ liệu công việc.

Người dùng kết nối ví MetaMask để tương tác trực tiếp với Smart Contract.

### Mục tiêu dự án

- Tìm hiểu công nghệ Blockchain và Ethereum.
- Thực hành lập trình Smart Contract bằng Solidity.
- Sử dụng Hardhat để biên dịch và triển khai Smart Contract.
- Kết nối ứng dụng React với Blockchain thông qua Ethers.js.
- Tìm hiểu cơ chế giao dịch và xác nhận giao dịch trên Blockchain.
- Xây dựng ứng dụng phi tập trung có khả năng tương tác với ví MetaMask.

---

## 2. Chức năng chính

| Chức năng | Mô tả |
|---|---|
| Connect Wallet | Kết nối ứng dụng với ví MetaMask. |
| Add Task | Thêm công việc mới lên Blockchain. |
| View Tasks | Hiển thị danh sách công việc của tài khoản hiện tại. |
| Complete Task | Đánh dấu công việc đã hoàn thành hoặc chưa hoàn thành. |
| Delete Task | Xóa công việc khỏi danh sách hiển thị theo logic Smart Contract. |
| Transaction Confirmation | Xác nhận các giao dịch thông qua MetaMask. |

### Quy trình hoạt động

1. Người dùng truy cập ứng dụng.
2. Kết nối ví MetaMask.
3. Frontend sử dụng Ethers.js để kết nối với Ethereum Provider.
4. Người dùng thực hiện thao tác quản lý công việc.
5. Ethers.js gửi yêu cầu tương tác với Smart Contract.
6. MetaMask yêu cầu người dùng xác nhận giao dịch.
7. Blockchain xử lý giao dịch và cập nhật trạng thái.
8. Frontend cập nhật danh sách công việc.

---

## 3. Công nghệ sử dụng

### Smart Contract & Blockchain

- **Solidity:** Ngôn ngữ lập trình Smart Contract.
- **Ethereum:** Nền tảng Blockchain.
- **Hardhat:** Môi trường phát triển, biên dịch và triển khai Smart Contract.
- **Ethers.js:** Thư viện JavaScript tương tác với Ethereum Blockchain.

### Frontend

- **React.js:** Xây dựng giao diện người dùng.
- **Vite:** Công cụ phát triển và đóng gói ứng dụng.
- **JavaScript:** Ngôn ngữ lập trình phía Frontend.
- **MetaMask:** Ví điện tử kết nối với Blockchain.

---

## 4. Cấu trúc thư mục

```text
dapp-todo/
│
├── contracts/
│   └── TodoList.sol              # Smart Contract
│
├── scripts/
│   └── deploy.js                 # Script triển khai Contract
│
├── test/
│   └── ...                       # Kiểm thử Smart Contract
│
├── web/
│   ├── public/
│   ├── src/
│   │   ├── components/           # Các thành phần giao diện
│   │   ├── hooks/
│   │   │   └── useTodo.js        # Logic tương tác Todo
│   │   ├── App.jsx               # Giao diện chính
│   │   └── main.jsx              # Điểm khởi chạy React
│   │
│   ├── package.json
│   └── ...
│
├── hardhat.config.js             # Cấu hình Hardhat
├── package.json                  # Dependencies Blockchain
├── package-lock.json
└── README.md
```

---

## 5. Yêu cầu môi trường

Trước khi chạy dự án, cần cài đặt:

- Node.js và npm.
- Git.
- Visual Studio Code.
- MetaMask Wallet (extension trên trình duyệt).

---

## 6. Hướng dẫn cài đặt và chạy dự án

### Bước 1: Clone repository

```bash
git clone https://github.com/NgocHieu1511/dapp-todo.git
```

Di chuyển vào thư mục dự án:

```bash
cd dapp-todo
```

### Bước 2: Cài đặt dependencies

Tại thư mục gốc:

```bash
npm install
```

### Bước 3: Khởi chạy Local Blockchain

Mở Terminal thứ nhất:

```bash
npx hardhat node
```

Hardhat sẽ khởi chạy một Blockchain cục bộ tại:

```text
RPC URL: http://127.0.0.1:8545
Chain ID: 31337
```

Giữ Terminal này hoạt động trong suốt quá trình sử dụng ứng dụng.

### Bước 4: Triển khai Smart Contract

Mở Terminal thứ hai tại thư mục gốc:

```bash
npx hardhat run scripts/deploy.js --network localhost
```

Sau khi triển khai thành công, Terminal sẽ hiển thị địa chỉ Smart Contract.

Ví dụ:

```text
TodoList deployed to: 0x...
```

Sau khi deploy `WorkspaceManager`, sao chép địa chỉ vào file `.env` ở thư mục gốc:

```env
WORKSPACE_CONTRACT_ADDRESS=0x...
```

Sau đó triển khai `WorkspaceTaskManager`:

```bash
npx hardhat run scripts/deployWorkspaceTask.js --network localhost
```

Lưu địa chỉ `WorkspaceTaskManager` vào `web/.env` với biến `VITE_WORKSPACE_TASK_CONTRACT_ADDRESS`.

### Bước 5: Cài đặt và chạy Frontend

Mở Terminal thứ ba:

```bash
cd web
```

Cài đặt dependencies:

```bash
npm install
```

Khởi chạy ứng dụng:

```bash
npm run dev
```

Truy cập ứng dụng tại:

```text
http://localhost:5173
```

---

## 7. Cấu hình MetaMask

Để ứng dụng có thể tương tác với Blockchain Local, cần thêm mạng Hardhat vào MetaMask.

| Thuộc tính | Giá trị |
|---|---|
| Network Name | Hardhat Local |
| RPC URL | http://127.0.0.1:8545 |
| Chain ID | 31337 |
| Currency Symbol | ETH |

### Import tài khoản thử nghiệm

1. Mở Terminal đang chạy Hardhat Node.
2. Sao chép Private Key của một tài khoản thử nghiệm.
3. Mở MetaMask.
4. Chọn Import Account.
5. Nhập Private Key.
6. Chuyển sang mạng Hardhat Local.

**Lưu ý bảo mật:** Chỉ sử dụng Private Key do Hardhat tạo ra để thử nghiệm trên môi trường Local. Không sử dụng Private Key của ví cá nhân hoặc tài khoản chứa tài sản thật.

---

## 8. Một số lưu ý khi sử dụng

- Hardhat Node phải được khởi chạy trước khi tương tác với ứng dụng.
- Smart Contract phải được triển khai trên mạng Local trước khi sử dụng.
- MetaMask phải kết nối đúng mạng Hardhat Local.
- Khi khởi động lại Hardhat Node, trạng thái Blockchain Local được khởi tạo lại.
- Cần triển khai lại Smart Contract và đồng bộ địa chỉ Contract với Frontend nếu địa chỉ thay đổi.
- Các giao dịch ghi dữ liệu cần được người dùng xác nhận trên MetaMask.
- Các tài khoản và ETH được Hardhat cung cấp chỉ phục vụ mục đích thử nghiệm.

### Khi MetaMask báo nonce quá cao trên mạng Hardhat

- Hardhat Node cục bộ không lưu trạng thái ví MetaMask. Khi node được khởi động lại, nonce/activity trong MetaMask có thể thuộc phiên cũ.
- Frontend không ép nonce thủ công, không chặn khi RPC báo latest/pending khác nhau, và chờ mỗi giao dịch hoàn tất trước khi cho phép gửi giao dịch tiếp theo.
- Khi Hardhat Local khởi động lại, MetaMask có thể vẫn giữ nonce từ phiên trước. Trước khi chuyển mạng hoặc gửi lại giao dịch, vào MetaMask và chọn Settings → Advanced → Clear activity tab data.
- Nếu vẫn gặp `Nonce too high`, trong MetaMask vào Settings → Advanced → Clear activity tab data (tên tùy phiên bản) cho mạng local, sau đó reload ứng dụng.
- Nếu reset activity không có tác dụng, remove mạng Hardhat Local khỏi MetaMask và thêm lại với RPC `http://127.0.0.1:8545`, Chain ID `31337`.
- Sau khi restart Hardhat Node, cần deploy lại contract và đồng bộ địa chỉ contract với frontend.

---

## 9. Kiến thức đạt được

Thông qua dự án, người phát triển có cơ hội thực hành:

- Kiến trúc và nguyên lý hoạt động của ứng dụng phi tập trung (DApp).
- Cách xây dựng và triển khai Smart Contract bằng Solidity.
- Cách sử dụng Hardhat trong phát triển Blockchain.
- Cơ chế giao dịch, Nonce và Gas trên Ethereum.
- Cách kết nối MetaMask với ứng dụng React.
- Cách sử dụng Ethers.js để đọc và ghi dữ liệu trên Blockchain.
- Quy trình tương tác giữa Frontend, Wallet, Smart Contract và Blockchain.

---

## 10. Thông tin dự án

- **Project Name:** Todo List DApp
- **Category:** Decentralized Application (DApp)
- **Blockchain:** Ethereum
- **Smart Contract Language:** Solidity
- **Development Environment:** Hardhat
- **Frontend:** React.js
- **Wallet:** MetaMask

**GitHub Repository:**  
https://github.com/NgocHieu1511/dapp-todo

---

*Developed for learning and practicing Blockchain application development.*

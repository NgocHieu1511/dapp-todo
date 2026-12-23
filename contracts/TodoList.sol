// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TodoList {
    struct Task {
        uint256 id;
        string content;
        bool completed;
        bool deleted;
        uint256 createdAt;
    }

    // Mỗi địa chỉ ví có danh sách task riêng
    mapping(address => Task[]) private tasks;

    event TaskCreated(address indexed owner, uint256 indexed id, string content);
    event TaskToggled(address indexed owner, uint256 indexed id, bool completed);
    event TaskDeleted(address indexed owner, uint256 indexed id);
    event TaskUpdated(address indexed owner, uint256 indexed id, string content);

    function isContinuation(bytes1 b) private pure returns (bool) {
        uint8 c = uint8(b);
        return c >= 0x80 && c <= 0xbf;
    }

    function utf8Length(string memory value) private pure returns (bool valid, uint256 length) {
        bytes memory s = bytes(value);
        uint256 i = 0;

        while (i < s.length) {
            uint8 b0 = uint8(s[i]);

            if (b0 <= 0x7f) {
                i += 1;
            } else if (b0 >= 0xc2 && b0 <= 0xdf) {
                if (i + 2 > s.length || !isContinuation(s[i + 1])) return (false, 0);
                i += 2;
            } else if (b0 >= 0xe0 && b0 <= 0xef) {
                if (i + 3 > s.length || !isContinuation(s[i + 1]) || !isContinuation(s[i + 2])) {
                    return (false, 0);
                }
                uint8 b1 = uint8(s[i + 1]);
                if ((b0 == 0xe0 && b1 < 0xa0) ||
                    (b0 == 0xed && b1 > 0x9f) ||
                    (b0 != 0xe0 && b0 != 0xed && (b1 < 0x80 || b1 > 0xbf))) {
                    return (false, 0);
                }
                i += 3;
            } else if (b0 >= 0xf0 && b0 <= 0xf4) {
                if (i + 4 > s.length ||
                    !isContinuation(s[i + 1]) ||
                    !isContinuation(s[i + 2]) ||
                    !isContinuation(s[i + 3])) {
                    return (false, 0);
                }
                uint8 b1 = uint8(s[i + 1]);
                if ((b0 == 0xf0 && b1 < 0x90) ||
                    (b0 == 0xf4 && b1 > 0x8f)) {
                    return (false, 0);
                }
                i += 4;
            } else {
                return (false, 0);
            }

            length += 1;
        }

        return (true, length);
    }

    function createTask(string calldata _content) external {
        require(bytes(_content).length > 0, "Noi dung khong duoc rong");
        (bool validUtf8, uint256 length) = utf8Length(_content);
        require(validUtf8, "Noi dung UTF-8 khong hop le");
        require(length <= 280, "Toi da 280 ky tu");

        uint256 id = tasks[msg.sender].length;
        tasks[msg.sender].push(Task(id, _content, false, false, block.timestamp));
        emit TaskCreated(msg.sender, id, _content);
    }

    function updateTask(uint256 _id, string calldata _content) external {
        require(_id < tasks[msg.sender].length, "Task khong ton tai");
        Task storage t = tasks[msg.sender][_id];
        require(!t.deleted, "Task da bi xoa");
        require(bytes(_content).length > 0, "Noi dung khong duoc rong");
        (bool validUtf8, uint256 length) = utf8Length(_content);
        require(validUtf8, "Noi dung UTF-8 khong hop le");
        require(length <= 280, "Toi da 280 ky tu");

        t.content = _content;
        emit TaskUpdated(msg.sender, _id, _content);
    }

    function toggleTask(uint256 _id) external {
        require(_id < tasks[msg.sender].length, "Task khong ton tai");
        Task storage t = tasks[msg.sender][_id];
        require(!t.deleted, "Task da bi xoa");
        t.completed = !t.completed;
        emit TaskToggled(msg.sender, _id, t.completed);
    }

    // Xóa mềm: blockchain không xóa được dữ liệu, chỉ đánh dấu
    function deleteTask(uint256 _id) external {
        require(_id < tasks[msg.sender].length, "Task khong ton tai");
        tasks[msg.sender][_id].deleted = true;
        emit TaskDeleted(msg.sender, _id);
    }

    function getMyTasks() external view returns (Task[] memory) {
        return tasks[msg.sender];
    }
}
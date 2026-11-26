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

    function createTask(string calldata _content) external {
        require(bytes(_content).length > 0, "Noi dung khong duoc rong");
        require(bytes(_content).length <= 280, "Toi da 280 ky tu");

        uint256 id = tasks[msg.sender].length;
        tasks[msg.sender].push(Task(id, _content, false, false, block.timestamp));
        emit TaskCreated(msg.sender, id, _content);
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
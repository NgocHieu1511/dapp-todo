
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TodoList {

    // 1. Trạng thái công việc
    enum Status {
        Todo,
        InProgress,
        Completed
    }

    // 2. Cấu trúc công việc
    struct Task {
        uint256 id;
        string content;
        string description;
        string category;

        uint8 priority;
        Status status;
        bool completed;

        uint256 deadline;
        uint256 createdAt;
        uint256 updatedAt;

        address owner;
        address assignee;

        bool deleted;
    }

    // 3. Lưu danh sách Task theo địa chỉ ví
    mapping(address => Task[]) private tasks;

    // 4. Events
    event TaskCreated(
        address indexed owner,
        uint256 indexed taskId,
        string content
    );

    event TaskUpdated(
        address indexed owner,
        uint256 indexed taskId
    );

    event TaskStatusUpdated(
        address indexed owner,
        uint256 indexed taskId,
        Status status
    );

    event TaskAssigned(
        address indexed owner,
        uint256 indexed taskId,
        address indexed assignee
    );

    event TaskDeleted(
        address indexed owner,
        uint256 indexed taskId
    );

    event TaskRestored(
        address indexed owner,
        uint256 indexed taskId
    );

    // 5. Modifier kiểm tra quyền sở hữu
    modifier onlyTaskOwner(uint256 taskId) {
        require(
            taskId < tasks[msg.sender].length,
            "Task does not exist"
        );

        require(
            tasks[msg.sender][taskId].owner == msg.sender,
            "Not task owner"
        );

        require(
            !tasks[msg.sender][taskId].deleted,
            "Task da bi xoa"
        );

        _;
    }

    // 6. Kiểm tra dữ liệu Task
    function validateTask(
        string memory content,
        string memory description,
        string memory category,
        uint8 priority,
        uint256 deadline
    ) private view {
        require(
            bytes(content).length > 0,
            "Noi dung khong duoc rong"
        );

        require(
            unicodeLength(content) <= 280,
            "Toi da 280 ky tu"
        );

        require(
            bytes(description).length <= 2000,
            "Description too long"
        );

        require(
            bytes(category).length <= 50,
            "Category too long"
        );

        require(
            priority >= 1 && priority <= 3,
            "Invalid priority"
        );

        require(
            deadline == 0 || deadline > block.timestamp,
            "Invalid deadline"
        );
    }

    function unicodeLength(
        string memory value
    ) private pure returns (uint256) {
        bytes memory valueBytes = bytes(value);
        uint256 length;

        for (uint256 i = 0; i < valueBytes.length; i++) {
            if ((uint8(valueBytes[i]) & 0xC0) != 0x80) {
                length++;
            }
        }

        return length;
    }

    // 7. Tạo Task cơ bản
    // Giữ lại tên hàm cũ để thuận tiện tích hợp.
    function createTask(
        string calldata content
    ) external {
        _createTask(
            content,
            "",
            "General",
            2,
            0
        );
    }

    // 8. Tạo Task đầy đủ thông tin
    function createTaskAdvanced(
        string calldata content,
        string calldata description,
        string calldata category,
        uint8 priority,
        uint256 deadline
    ) external {
        _createTask(
            content,
            description,
            category,
            priority,
            deadline
        );
    }

    function _createTask(
        string memory content,
        string memory description,
        string memory category,
        uint8 priority,
        uint256 deadline
    ) private {
        validateTask(
            content,
            description,
            category,
            priority,
            deadline
        );

        uint256 taskId = tasks[msg.sender].length;

        tasks[msg.sender].push(
            Task({
                id: taskId,
                content: content,
                description: description,
                category: category,
                priority: priority,
                status: Status.Todo,
                completed: false,
                deadline: deadline,
                createdAt: block.timestamp,
                updatedAt: block.timestamp,
                owner: msg.sender,
                assignee: msg.sender,
                deleted: false
            })
        );

        emit TaskCreated(
            msg.sender,
            taskId,
            content
        );
    }

    // 9. Cập nhật tiêu đề
    function updateTask(
        uint256 taskId,
        string calldata content
    ) external onlyTaskOwner(taskId) {
        require(
            bytes(content).length > 0,
            "Noi dung khong duoc rong"
        );

        require(
            unicodeLength(content) <= 280,
            "Toi da 280 ky tu"
        );

        Task storage task = tasks[msg.sender][taskId];

        task.content = content;
        task.updatedAt = block.timestamp;

        emit TaskUpdated(msg.sender, taskId);
    }

    // 10. Cập nhật thông tin chi tiết
    function updateTaskDetails(
        uint256 taskId,
        string calldata description,
        string calldata category,
        uint8 priority,
        uint256 deadline
    ) external onlyTaskOwner(taskId) {
        require(
            bytes(description).length <= 2000,
            "Description too long"
        );

        require(
            bytes(category).length <= 50,
            "Category too long"
        );

        require(
            priority >= 1 && priority <= 3,
            "Invalid priority"
        );

        require(
            deadline == 0 || deadline > block.timestamp,
            "Invalid deadline"
        );

        Task storage task = tasks[msg.sender][taskId];

        task.description = description;
        task.category = category;
        task.priority = priority;
        task.deadline = deadline;
        task.updatedAt = block.timestamp;

        emit TaskUpdated(msg.sender, taskId);
    }

    // 11. Cập nhật trạng thái
    function updateTaskStatus(
        uint256 taskId,
        Status newStatus
    ) external {
        require(
            taskId < tasks[msg.sender].length,
            "Task does not exist"
        );

        Task storage task = tasks[msg.sender][taskId];

        require(!task.deleted, "Task deleted");

        require(
            msg.sender == task.owner ||
            msg.sender == task.assignee,
            "Not authorized"
        );

        task.status = newStatus;
        task.completed = newStatus == Status.Completed;
        task.updatedAt = block.timestamp;

        emit TaskStatusUpdated(
            task.owner,
            taskId,
            newStatus
        );
    }

    // 12. Tương thích chức năng toggle cũ
    function toggleTask(
        uint256 taskId
    ) external onlyTaskOwner(taskId) {
        Task storage task = tasks[msg.sender][taskId];

        if (task.status == Status.Completed) {
            task.status = Status.Todo;
            task.completed = false;
        } else {
            task.status = Status.Completed;
            task.completed = true;
        }

        task.updatedAt = block.timestamp;

        emit TaskStatusUpdated(
            msg.sender,
            taskId,
            task.status
        );
    }

    // 13. Giao Task cho ví khác
    function assignTask(
        uint256 taskId,
        address assignee
    ) external onlyTaskOwner(taskId) {
        require(
            assignee != address(0),
            "Invalid assignee"
        );

        Task storage task = tasks[msg.sender][taskId];

        task.assignee = assignee;
        task.updatedAt = block.timestamp;

        emit TaskAssigned(
            msg.sender,
            taskId,
            assignee
        );
    }

    // 14. Xóa mềm
    function deleteTask(
        uint256 taskId
    ) external onlyTaskOwner(taskId) {
        Task storage task = tasks[msg.sender][taskId];

        task.deleted = true;
        task.updatedAt = block.timestamp;

        emit TaskDeleted(msg.sender, taskId);
    }

    // 15. Khôi phục Task
    function restoreTask(
        uint256 taskId
    ) external {
        require(
            taskId < tasks[msg.sender].length,
            "Task does not exist"
        );

        Task storage task = tasks[msg.sender][taskId];

        require(
            task.owner == msg.sender,
            "Not task owner"
        );

        require(task.deleted, "Task not deleted");

        task.deleted = false;
        task.updatedAt = block.timestamp;

        emit TaskRestored(msg.sender, taskId);
    }

    // 16. Lấy toàn bộ Task của ví
    function getMyTasks()
        external
        view
        returns (Task[] memory)
    {
        return tasks[msg.sender];
    }

    // 17. Lấy chi tiết một Task
    function getTask(
        uint256 taskId
    ) external view returns (Task memory) {
        require(
            taskId < tasks[msg.sender].length,
            "Task does not exist"
        );

        return tasks[msg.sender][taskId];
    }

    // 18. Đếm tổng Task
    function getTaskCount()
        external
        view
        returns (uint256)
    {
        return tasks[msg.sender].length;
    }
}

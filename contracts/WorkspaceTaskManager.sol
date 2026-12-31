
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * Interface kết nối với WorkspaceManager.sol
 *
 * Role:
 * None   = 0
 * Member = 1
 * Admin  = 2
 * Owner  = 3
 */
interface IWorkspaceManager {
    function getMemberRole(
        uint256 workspaceId,
        address member
    ) external view returns (uint8);
}

contract WorkspaceTaskManager {

    // ============================================
    // 1. KẾT NỐI WORKSPACE MANAGER
    // ============================================

    IWorkspaceManager public immutable workspaceManager;

    constructor(address workspaceManagerAddress) {
        require(
            workspaceManagerAddress != address(0),
            "Invalid WorkspaceManager address"
        );

        workspaceManager = IWorkspaceManager(
            workspaceManagerAddress
        );
    }

    // ============================================
    // 2. ENUMS
    // ============================================

    enum Status {
        Todo,
        InProgress,
        Completed
    }

    // ============================================
    // 3. STRUCT TASK
    // ============================================

    struct Task {
        uint256 id;
        uint256 workspaceId;

        string content;
        string description;
        string category;

        uint8 priority;
        Status status;

        uint256 deadline;
        uint256 createdAt;
        uint256 updatedAt;

        address creator;
        address assignee;

        bool deleted;
    }

    // ============================================
    // 4. STORAGE
    // ============================================

    mapping(uint256 => Task[]) private workspaceTasks;

    // ============================================
    // 5. EXISTING EVENTS
    // ============================================

    event WorkspaceTaskCreated(
        uint256 indexed workspaceId,
        uint256 indexed taskId,
        address indexed creator,
        address assignee,
        string content
    );

    event WorkspaceTaskUpdated(
        uint256 indexed workspaceId,
        uint256 indexed taskId
    );

    event WorkspaceTaskStatusUpdated(
        uint256 indexed workspaceId,
        uint256 indexed taskId,
        Status status
    );

    event WorkspaceTaskAssigned(
        uint256 indexed workspaceId,
        uint256 indexed taskId,
        address indexed assignee
    );

    event WorkspaceTaskDeleted(
        uint256 indexed workspaceId,
        uint256 indexed taskId
    );

    // ============================================
    // 6. ACTIVITY HISTORY
    // ============================================

    /*
        Action:
        8  = TaskCreated
        9  = TaskUpdated
        10 = TaskAssigned
        11 = TaskStatusChanged
        12 = TaskDeleted

        TargetType:
        1 = Workspace
        2 = Member
        3 = Task

        oldValue / newValue:
        - Status: giá trị enum Status.
        - Assignee: địa chỉ được chuyển thành uint256.
        - Các trường không áp dụng: 0.
    */

    event ActivityRecorded(
        uint256 indexed workspaceId,
        address indexed actor,
        uint8 indexed action,
        uint8 targetType,
        uint256 targetId,
        address subject,
        uint256 oldValue,
        uint256 newValue,
        string details
    );

    // ============================================
    // 7. MODIFIERS
    // ============================================

    modifier onlyWorkspaceMember(uint256 workspaceId) {
        require(
            workspaceManager.getMemberRole(
                workspaceId,
                msg.sender
            ) != 0,
            "Not a workspace member"
        );

        _;
    }

    modifier onlyAdminOrOwner(uint256 workspaceId) {
        uint8 role = workspaceManager.getMemberRole(
            workspaceId,
            msg.sender
        );

        require(
            role == 2 || role == 3,
            "Only admin or owner"
        );

        _;
    }

    modifier taskExists(
        uint256 workspaceId,
        uint256 taskId
    ) {
        require(
            taskId < workspaceTasks[workspaceId].length,
            "Task does not exist"
        );

        require(
            !workspaceTasks[workspaceId][taskId].deleted,
            "Task has been deleted"
        );

        _;
    }

    // ============================================
    // 8. VALIDATE TASK
    // ============================================

    function validateTask(
        string memory content,
        string memory description,
        string memory category,
        uint8 priority,
        uint256 deadline
    ) private view {
        require(
            bytes(content).length > 0,
            "Content cannot be empty"
        );

        require(
            unicodeLength(content) <= 280,
            "Content max 280 characters"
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

    // ============================================
    // 9. UNICODE LENGTH
    // ============================================

    function unicodeLength(
        string memory value
    ) private pure returns (uint256) {
        bytes memory valueBytes = bytes(value);

        uint256 length;

        for (uint256 i = 0; i < valueBytes.length; i++) {
            if (
                (uint8(valueBytes[i]) & 0xC0) != 0x80
            ) {
                length++;
            }
        }

        return length;
    }

    // ============================================
    // 10. CREATE TASK
    // ============================================

    function createTask(
        uint256 workspaceId,
        string calldata content,
        string calldata description,
        string calldata category,
        uint8 priority,
        uint256 deadline,
        address assignee
    )
        external
        onlyAdminOrOwner(workspaceId)
        returns (uint256)
    {
        validateTask(
            content,
            description,
            category,
            priority,
            deadline
        );

        // Mặc định giao Task cho người tạo.
        if (assignee == address(0)) {
            assignee = msg.sender;
        }

        // Người được giao phải là thành viên Workspace.
        require(
            workspaceManager.getMemberRole(
                workspaceId,
                assignee
            ) != 0,
            "Assignee is not a workspace member"
        );

        uint256 taskId = workspaceTasks[workspaceId].length;

        workspaceTasks[workspaceId].push(
            Task({
                id: taskId,
                workspaceId: workspaceId,
                content: content,
                description: description,
                category: category,
                priority: priority,
                status: Status.Todo,
                deadline: deadline,
                createdAt: block.timestamp,
                updatedAt: block.timestamp,
                creator: msg.sender,
                assignee: assignee,
                deleted: false
            })
        );

        // Existing event
        emit WorkspaceTaskCreated(
            workspaceId,
            taskId,
            msg.sender,
            assignee,
            content
        );

        // Activity History
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            8,
            3,
            taskId,
            assignee,
            0,
            0,
            "Task created"
        );

        return taskId;
    }

    // ============================================
    // 11. UPDATE TASK
    // ============================================

    function updateTask(
        uint256 workspaceId,
        uint256 taskId,
        string calldata content,
        string calldata description,
        string calldata category,
        uint8 priority,
        uint256 deadline
    )
        external
        onlyAdminOrOwner(workspaceId)
        taskExists(workspaceId, taskId)
    {
        validateTask(
            content,
            description,
            category,
            priority,
            deadline
        );

        Task storage task =
            workspaceTasks[workspaceId][taskId];

        task.content = content;
        task.description = description;
        task.category = category;
        task.priority = priority;
        task.deadline = deadline;
        task.updatedAt = block.timestamp;

        // Existing event
        emit WorkspaceTaskUpdated(
            workspaceId,
            taskId
        );

        // Activity History
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            9,
            3,
            taskId,
            task.assignee,
            0,
            0,
            "Task updated"
        );
    }

    // ============================================
    // 12. ASSIGN TASK
    // ============================================

    function assignTask(
        uint256 workspaceId,
        uint256 taskId,
        address assignee
    )
        external
        onlyAdminOrOwner(workspaceId)
        taskExists(workspaceId, taskId)
    {
        require(
            assignee != address(0),
            "Invalid assignee"
        );

        require(
            workspaceManager.getMemberRole(
                workspaceId,
                assignee
            ) != 0,
            "Assignee is not a workspace member"
        );

        Task storage task =
            workspaceTasks[workspaceId][taskId];

        // Lưu người nhận cũ trước khi cập nhật.
        address oldAssignee = task.assignee;

        task.assignee = assignee;
        task.updatedAt = block.timestamp;

        // Existing event
        emit WorkspaceTaskAssigned(
            workspaceId,
            taskId,
            assignee
        );

        // Activity History
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            10,
            3,
            taskId,
            assignee,
            uint256(uint160(oldAssignee)),
            uint256(uint160(assignee)),
            "Task assigned"
        );
    }

    // ============================================
    // 13. UPDATE TASK STATUS
    // ============================================

    function updateTaskStatus(
        uint256 workspaceId,
        uint256 taskId,
        Status newStatus
    )
        external
        onlyWorkspaceMember(workspaceId)
        taskExists(workspaceId, taskId)
    {
        Task storage task =
            workspaceTasks[workspaceId][taskId];

        uint8 role = workspaceManager.getMemberRole(
            workspaceId,
            msg.sender
        );

        // Member chỉ cập nhật Task được giao cho mình.
        require(
            role == 2 ||
            role == 3 ||
            task.assignee == msg.sender,
            "Not authorized to update status"
        );

        // Lưu trạng thái cũ trước khi cập nhật.
        Status oldStatus = task.status;

        task.status = newStatus;
        task.updatedAt = block.timestamp;

        // Existing event
        emit WorkspaceTaskStatusUpdated(
            workspaceId,
            taskId,
            newStatus
        );

        // Activity History
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            11,
            3,
            taskId,
            task.assignee,
            uint256(oldStatus),
            uint256(newStatus),
            "Task status changed"
        );
    }

    // ============================================
    // 14. DELETE TASK
    // ============================================

    function deleteTask(
        uint256 workspaceId,
        uint256 taskId
    )
        external
        onlyAdminOrOwner(workspaceId)
        taskExists(workspaceId, taskId)
    {
        Task storage task =
            workspaceTasks[workspaceId][taskId];

        task.deleted = true;
        task.updatedAt = block.timestamp;

        // Existing event
        emit WorkspaceTaskDeleted(
            workspaceId,
            taskId
        );

        // Activity History
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            12,
            3,
            taskId,
            task.assignee,
            0,
            0,
            "Task deleted"
        );
    }

    // ============================================
    // 15. GET WORKSPACE TASKS
    // ============================================

    function getWorkspaceTasks(
        uint256 workspaceId
    )
        external
        view
        onlyWorkspaceMember(workspaceId)
        returns (Task[] memory)
    {
        return workspaceTasks[workspaceId];
    }

    // ============================================
    // 16. GET TASK
    // ============================================

    function getTask(
        uint256 workspaceId,
        uint256 taskId
    )
        external
        view
        onlyWorkspaceMember(workspaceId)
        taskExists(workspaceId, taskId)
        returns (Task memory)
    {
        return workspaceTasks[workspaceId][taskId];
    }

    // ============================================
    // 17. GET TASK COUNT
    // ============================================

    function getTaskCount(
        uint256 workspaceId
    )
        external
        view
        onlyWorkspaceMember(workspaceId)
        returns (uint256)
    {
        return workspaceTasks[workspaceId].length;
    }
}


const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("WorkspaceTaskManager", function () {
    let workspaceManager;
    let workspaceTaskManager;

    let owner;
    let admin;
    let member;
    let member2;
    let outsider;

    let workspaceId = 1;

    const ROLE = {
        MEMBER: 1,
        ADMIN: 2,
        OWNER: 3,
    };

    const STATUS = {
        TODO: 0,
        IN_PROGRESS: 1,
        COMPLETED: 2,
    };

    // Chạy trước mỗi test
    beforeEach(async function () {
        [
            owner,
            admin,
            member,
            member2,
            outsider
        ] = await ethers.getSigners();

        // Deploy WorkspaceManager
        const WorkspaceManager = await ethers.getContractFactory(
            "WorkspaceManager"
        );

        workspaceManager = await WorkspaceManager.deploy();

        await workspaceManager.waitForDeployment();

        // Tạo Workspace
        await workspaceManager.createWorkspace(
            "DApp Todo Workspace"
        );

        // Thêm Admin
        await workspaceManager.addMember(
            workspaceId,
            admin.address,
            ROLE.ADMIN
        );

        // Thêm Member
        await workspaceManager.addMember(
            workspaceId,
            member.address,
            ROLE.MEMBER
        );

        // Thêm Member thứ hai
        await workspaceManager.addMember(
            workspaceId,
            member2.address,
            ROLE.MEMBER
        );

        // Deploy WorkspaceTaskManager
        const WorkspaceTaskManager =
            await ethers.getContractFactory(
                "WorkspaceTaskManager"
            );

        workspaceTaskManager =
            await WorkspaceTaskManager.deploy(
                await workspaceManager.getAddress()
            );

        await workspaceTaskManager.waitForDeployment();
    });

    // Hàm hỗ trợ tạo Task
    async function createSampleTask(
        assignee = member.address
    ) {
        await workspaceTaskManager
            .connect(owner)
            .createTask(
                workspaceId,
                "Build DApp Todo",
                "Develop Workspace Task feature",
                "Development",
                2,
                0,
                assignee
            );
    }

    // TEST 1: Owner tạo Task
    it("Owner should create a task", async function () {
        await createSampleTask();

        const tasks =
            await workspaceTaskManager
                .connect(owner)
                .getWorkspaceTasks(workspaceId);

        expect(tasks.length).to.equal(1);
        expect(tasks[0].content).to.equal("Build DApp Todo");
        expect(tasks[0].creator).to.equal(owner.address);
        expect(tasks[0].assignee).to.equal(member.address);
        expect(tasks[0].status).to.equal(STATUS.TODO);
        expect(tasks[0].deleted).to.equal(false);
    });

    // TEST 2: Admin tạo Task
    it("Admin should create a task", async function () {
        await workspaceTaskManager
            .connect(admin)
            .createTask(
                workspaceId,
                "Admin Task",
                "Task created by admin",
                "Development",
                1,
                0,
                member.address
            );

        const tasks =
            await workspaceTaskManager
                .connect(admin)
                .getWorkspaceTasks(workspaceId);

        expect(tasks.length).to.equal(1);
        expect(tasks[0].creator).to.equal(admin.address);
    });

    // TEST 3: Member không được tạo Task
    it("Member should not create a task", async function () {
        await expect(
            workspaceTaskManager
                .connect(member)
                .createTask(
                    workspaceId,
                    "Invalid Task",
                    "",
                    "General",
                    1,
                    0,
                    member.address
                )
        ).to.be.revertedWith("Only admin or owner");
    });

    // TEST 4: Owner có thể giao Task
    it("Owner should assign task to a member", async function () {
        await createSampleTask();

        await workspaceTaskManager
            .connect(owner)
            .assignTask(
                workspaceId,
                0,
                member2.address
            );

        const task =
            await workspaceTaskManager
                .connect(owner)
                .getTask(workspaceId, 0);

        expect(task.assignee).to.equal(member2.address);
    });

    // TEST 5: Admin có thể giao Task
    it("Admin should assign task to a member", async function () {
        await createSampleTask();

        await workspaceTaskManager
            .connect(admin)
            .assignTask(
                workspaceId,
                0,
                member2.address
            );

        const task =
            await workspaceTaskManager
                .connect(owner)
                .getTask(workspaceId, 0);

        expect(task.assignee).to.equal(member2.address);
    });

    // TEST 6: Member cập nhật trạng thái Task được giao
    it("Assigned member should update task status", async function () {
        await createSampleTask();

        await workspaceTaskManager
            .connect(member)
            .updateTaskStatus(
                workspaceId,
                0,
                STATUS.IN_PROGRESS
            );

        const task =
            await workspaceTaskManager
                .connect(member)
                .getTask(workspaceId, 0);

        expect(task.status).to.equal(STATUS.IN_PROGRESS);
    });

    // TEST 7: Member không được cập nhật Task của người khác
    it("Member should not update another member's task", async function () {
        await createSampleTask(member.address);

        await expect(
            workspaceTaskManager
                .connect(member2)
                .updateTaskStatus(
                    workspaceId,
                    0,
                    STATUS.COMPLETED
                )
        ).to.be.revertedWith(
            "Not authorized to update status"
        );
    });

    // TEST 8: Owner cập nhật trạng thái Task bất kỳ
    it("Owner should update any task status", async function () {
        await createSampleTask();

        await workspaceTaskManager
            .connect(owner)
            .updateTaskStatus(
                workspaceId,
                0,
                STATUS.COMPLETED
            );

        const task =
            await workspaceTaskManager
                .connect(owner)
                .getTask(workspaceId, 0);

        expect(task.status).to.equal(STATUS.COMPLETED);
    });

    // TEST 9: Admin cập nhật trạng thái Task bất kỳ
    it("Admin should update any task status", async function () {
        await createSampleTask();

        await workspaceTaskManager
            .connect(admin)
            .updateTaskStatus(
                workspaceId,
                0,
                STATUS.COMPLETED
            );

        const task =
            await workspaceTaskManager
                .connect(owner)
                .getTask(workspaceId, 0);

        expect(task.status).to.equal(STATUS.COMPLETED);
    });

    // TEST 10: Owner cập nhật thông tin Task
    it("Owner should update task details", async function () {
        await createSampleTask();

        await workspaceTaskManager
            .connect(owner)
            .updateTask(
                workspaceId,
                0,
                "Updated Task",
                "Updated description",
                "Testing",
                3,
                0
            );

        const task =
            await workspaceTaskManager
                .connect(owner)
                .getTask(workspaceId, 0);

        expect(task.content).to.equal("Updated Task");
        expect(task.description).to.equal("Updated description");
        expect(task.category).to.equal("Testing");
        expect(task.priority).to.equal(3);
    });

    // TEST 11: Admin cập nhật thông tin Task
    it("Admin should update task details", async function () {
        await createSampleTask();

        await workspaceTaskManager
            .connect(admin)
            .updateTask(
                workspaceId,
                0,
                "Admin Updated Task",
                "Updated by admin",
                "Development",
                1,
                0
            );

        const task =
            await workspaceTaskManager
                .connect(owner)
                .getTask(workspaceId, 0);

        expect(task.content).to.equal("Admin Updated Task");
    });

    // TEST 12: Member không được sửa nội dung Task
    it("Member should not update task details", async function () {
        await createSampleTask();

        await expect(
            workspaceTaskManager
                .connect(member)
                .updateTask(
                    workspaceId,
                    0,
                    "Invalid Update",
                    "",
                    "General",
                    1,
                    0
                )
        ).to.be.revertedWith("Only admin or owner");
    });

    // TEST 13: Owner xóa Task
    it("Owner should delete task", async function () {
        await createSampleTask();

        await workspaceTaskManager
            .connect(owner)
            .deleteTask(workspaceId, 0);

        const tasks =
            await workspaceTaskManager
                .connect(owner)
                .getWorkspaceTasks(workspaceId);

        expect(tasks[0].deleted).to.equal(true);
    });

    // TEST 14: Admin xóa Task
    it("Admin should delete task", async function () {
        await createSampleTask();

        await workspaceTaskManager
            .connect(admin)
            .deleteTask(workspaceId, 0);

        const tasks =
            await workspaceTaskManager
                .connect(owner)
                .getWorkspaceTasks(workspaceId);

        expect(tasks[0].deleted).to.equal(true);
    });

    // TEST 15: Member không được xóa Task
    it("Member should not delete task", async function () {
        await createSampleTask();

        await expect(
            workspaceTaskManager
                .connect(member)
                .deleteTask(workspaceId, 0)
        ).to.be.revertedWith("Only admin or owner");
    });

    // TEST 16: Người ngoài Workspace không được xem Task
    it("Outsider should not view workspace tasks", async function () {
        await createSampleTask();

        await expect(
            workspaceTaskManager
                .connect(outsider)
                .getWorkspaceTasks(workspaceId)
        ).to.be.revertedWith("Not a workspace member");
    });

    // TEST 17: Không thể giao Task cho người ngoài Workspace
    it("Should not assign task to outsider", async function () {
        await expect(
            workspaceTaskManager
                .connect(owner)
                .createTask(
                    workspaceId,
                    "Invalid Assignee",
                    "",
                    "General",
                    1,
                    0,
                    outsider.address
                )
        ).to.be.revertedWith(
            "Assignee is not a workspace member"
        );
    });

    // TEST 18: Không thể tạo Task với nội dung rỗng
    it("Should reject empty task content", async function () {
        await expect(
            workspaceTaskManager
                .connect(owner)
                .createTask(
                    workspaceId,
                    "",
                    "",
                    "General",
                    1,
                    0,
                    member.address
                )
        ).to.be.revertedWith(
            "Content cannot be empty"
        );
    });

    // TEST 19: Không thể tạo Task với priority không hợp lệ
    it("Should reject invalid priority", async function () {
        await expect(
            workspaceTaskManager
                .connect(owner)
                .createTask(
                    workspaceId,
                    "Invalid Priority",
                    "",
                    "General",
                    4,
                    0,
                    member.address
                )
        ).to.be.revertedWith("Invalid priority");
    });

    // TEST 20: Không thể sửa Task đã xóa
    it("Should not update deleted task", async function () {
        await createSampleTask();

        await workspaceTaskManager
            .connect(owner)
            .deleteTask(workspaceId, 0);

        await expect(
            workspaceTaskManager
                .connect(owner)
                .updateTask(
                    workspaceId,
                    0,
                    "Updated Task",
                    "",
                    "General",
                    1,
                    0
                )
        ).to.be.revertedWith("Task has been deleted");
    });

});

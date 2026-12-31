
const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

// ============================================
// ACTION CODES
// ============================================

const ACTION = {
    TASK_CREATED: 8,
    TASK_UPDATED: 9,
    TASK_ASSIGNED: 10,
    TASK_STATUS_CHANGED: 11,
    TASK_DELETED: 12,
};

// ============================================
// TARGET TYPES
// ============================================

const TARGET = {
    TASK: 3,
};

// ============================================
// ROLE
// ============================================

const ROLE = {
    NONE: 0,
    MEMBER: 1,
    ADMIN: 2,
    OWNER: 3,
};

// ============================================
// TASK STATUS
// ============================================

const STATUS = {
    TODO: 0,
    IN_PROGRESS: 1,
    COMPLETED: 2,
};

// ============================================
// FIXTURE
// ============================================

describe("WorkspaceTaskManager - Activity History", function () {

    async function deployFixture() {

        const [
            owner,
            member,
            member2,
        ] = await ethers.getSigners();

        // Deploy WorkspaceManager
        const WorkspaceManager =
            await ethers.getContractFactory("WorkspaceManager");

        const workspaceManager =
            await WorkspaceManager.deploy();

        await workspaceManager.waitForDeployment();

        // Create workspace
        await workspaceManager
            .connect(owner)
            .createWorkspace("Team Alpha");

        // Add two members
        await workspaceManager
            .connect(owner)
            .addMember(
                1,
                member.address,
                ROLE.MEMBER
            );

        await workspaceManager
            .connect(owner)
            .addMember(
                1,
                member2.address,
                ROLE.MEMBER
            );

        // Deploy WorkspaceTaskManager
        const WorkspaceTaskManager =
            await ethers.getContractFactory("WorkspaceTaskManager");

        const taskManager =
            await WorkspaceTaskManager.deploy(
                await workspaceManager.getAddress()
            );

        await taskManager.waitForDeployment();

        return {
            workspaceManager,
            taskManager,
            owner,
            member,
            member2,
            workspaceId: 1,
        };
    }

    // Fixture with one existing task
    async function taskFixture() {

        const context = await deployFixture();

        const {
            taskManager,
            owner,
            member,
            workspaceId,
        } = context;

        await taskManager
            .connect(owner)
            .createTask(
                workspaceId,
                "Complete project",
                "Finish the project",
                "Development",
                2,
                0,
                member.address
            );

        return context;
    }

    // ============================================
    // 1. CREATE TASK
    // ============================================

    describe("TaskCreated Activity", function () {

        it("Should record activity when a task is created", async function () {

            const {
                taskManager,
                owner,
                member,
                workspaceId,
            } = await loadFixture(deployFixture);

            await expect(
                taskManager
                    .connect(owner)
                    .createTask(
                        workspaceId,
                        "Complete project",
                        "Finish the project",
                        "Development",
                        2,
                        0,
                        member.address
                    )
            )
                .to.emit(taskManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    owner.address,
                    ACTION.TASK_CREATED,
                    TARGET.TASK,
                    0,
                    member.address,
                    0,
                    0,
                    "Task created"
                );
        });
    });

    // ============================================
    // 2. UPDATE TASK
    // ============================================

    describe("TaskUpdated Activity", function () {

        it("Should record activity when a task is updated", async function () {

            const {
                taskManager,
                owner,
                member,
                workspaceId,
            } = await loadFixture(taskFixture);

            await expect(
                taskManager
                    .connect(owner)
                    .updateTask(
                        workspaceId,
                        0,
                        "Updated project",
                        "Updated description",
                        "Testing",
                        3,
                        0
                    )
            )
                .to.emit(taskManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    owner.address,
                    ACTION.TASK_UPDATED,
                    TARGET.TASK,
                    0,
                    member.address,
                    0,
                    0,
                    "Task updated"
                );
        });
    });

    // ============================================
    // 3. ASSIGN TASK
    // ============================================

    describe("TaskAssigned Activity", function () {

        it("Should record old and new assignee", async function () {

            const {
                taskManager,
                owner,
                member,
                member2,
                workspaceId,
            } = await loadFixture(taskFixture);

            await expect(
                taskManager
                    .connect(owner)
                    .assignTask(
                        workspaceId,
                        0,
                        member2.address
                    )
            )
                .to.emit(taskManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    owner.address,
                    ACTION.TASK_ASSIGNED,
                    TARGET.TASK,
                    0,
                    member2.address,
                    BigInt(member.address),
                    BigInt(member2.address),
                    "Task assigned"
                );
        });
    });

    // ============================================
    // 4. UPDATE TASK STATUS
    // ============================================

    describe("TaskStatusChanged Activity", function () {

        it("Should record old and new task status", async function () {

            const {
                taskManager,
                member,
                workspaceId,
            } = await loadFixture(taskFixture);

            await expect(
                taskManager
                    .connect(member)
                    .updateTaskStatus(
                        workspaceId,
                        0,
                        STATUS.IN_PROGRESS
                    )
            )
                .to.emit(taskManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    member.address,
                    ACTION.TASK_STATUS_CHANGED,
                    TARGET.TASK,
                    0,
                    member.address,
                    STATUS.TODO,
                    STATUS.IN_PROGRESS,
                    "Task status changed"
                );
        });
    });

    // ============================================
    // 5. DELETE TASK
    // ============================================

    describe("TaskDeleted Activity", function () {

        it("Should record activity when a task is deleted", async function () {

            const {
                taskManager,
                owner,
                member,
                workspaceId,
            } = await loadFixture(taskFixture);

            await expect(
                taskManager
                    .connect(owner)
                    .deleteTask(
                        workspaceId,
                        0
                    )
            )
                .to.emit(taskManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    owner.address,
                    ACTION.TASK_DELETED,
                    TARGET.TASK,
                    0,
                    member.address,
                    0,
                    0,
                    "Task deleted"
                );
        });
    });
});

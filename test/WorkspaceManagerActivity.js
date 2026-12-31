
const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

// Action codes
const ACTION = {
    WORKSPACE_CREATED: 1,
    WORKSPACE_RENAMED: 2,
    MEMBER_ADDED: 3,
    MEMBER_REMOVED: 4,
    MEMBER_LEFT: 5,
    MEMBER_ROLE_UPDATED: 6,
    OWNERSHIP_TRANSFERRED: 7,
};

// Target types
const TARGET = {
    WORKSPACE: 1,
    MEMBER: 2,
};

const ROLE = {
    NONE: 0,
    MEMBER: 1,
    ADMIN: 2,
    OWNER: 3,
};

describe("WorkspaceManager - Activity History", function () {

    async function deployFixture() {
        const [
            owner,
            member,
            member2,
            newOwner
        ] = await ethers.getSigners();

        const WorkspaceManager =
            await ethers.getContractFactory("WorkspaceManager");

        const workspaceManager =
            await WorkspaceManager.deploy();

        await workspaceManager.waitForDeployment();

        return {
            workspaceManager,
            owner,
            member,
            member2,
            newOwner,
        };
    }

    async function workspaceFixture() {
        const context = await deployFixture();

        const {
            workspaceManager,
            owner,
            member,
            member2,
            newOwner,
        } = context;

        await workspaceManager
            .connect(owner)
            .createWorkspace("Team Alpha");

        await workspaceManager
            .connect(owner)
            .addMember(1, member.address, ROLE.MEMBER);

        return {
            ...context,
            workspaceId: 1,
        };
    }

    // ============================================
    // 1. CREATE WORKSPACE
    // ============================================

    describe("WorkspaceCreated Activity", function () {

        it("Should record activity when workspace is created", async function () {

            const {
                workspaceManager,
                owner,
            } = await loadFixture(deployFixture);

            await expect(
                workspaceManager
                    .connect(owner)
                    .createWorkspace("Team Alpha")
            )
                .to.emit(workspaceManager, "ActivityRecorded")
                .withArgs(
                    1,
                    owner.address,
                    ACTION.WORKSPACE_CREATED,
                    TARGET.WORKSPACE,
                    1,
                    owner.address,
                    0,
                    0,
                    "Workspace created"
                );
        });
    });

    // ============================================
    // 2. RENAME WORKSPACE
    // ============================================

    describe("WorkspaceRenamed Activity", function () {

        it("Should record old and new workspace names", async function () {

            const {
                workspaceManager,
                owner,
                workspaceId,
            } = await loadFixture(workspaceFixture);

            await expect(
                workspaceManager
                    .connect(owner)
                    .updateWorkspaceName(
                        workspaceId,
                        "Team Beta"
                    )
            )
                .to.emit(workspaceManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    owner.address,
                    ACTION.WORKSPACE_RENAMED,
                    TARGET.WORKSPACE,
                    workspaceId,
                    ethers.ZeroAddress,
                    0,
                    0,
                    "Workspace renamed from Team Alpha to Team Beta"
                );
        });
    });

    // ============================================
    // 3. ADD MEMBER
    // ============================================

    describe("MemberAdded Activity", function () {

        it("Should record actor, member and assigned role", async function () {

            const {
                workspaceManager,
                owner,
                member2,
                workspaceId,
            } = await loadFixture(workspaceFixture);

            await expect(
                workspaceManager
                    .connect(owner)
                    .addMember(
                        workspaceId,
                        member2.address,
                        ROLE.MEMBER
                    )
            )
                .to.emit(workspaceManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    owner.address,
                    ACTION.MEMBER_ADDED,
                    TARGET.MEMBER,
                    0,
                    member2.address,
                    ROLE.NONE,
                    ROLE.MEMBER,
                    "Member added to workspace"
                );
        });
    });

    // ============================================
    // 4. REMOVE MEMBER
    // ============================================

    describe("MemberRemoved Activity", function () {

        it("Should record who removed the member", async function () {

            const {
                workspaceManager,
                owner,
                member,
                workspaceId,
            } = await loadFixture(workspaceFixture);

            await expect(
                workspaceManager
                    .connect(owner)
                    .removeMember(
                        workspaceId,
                        member.address
                    )
            )
                .to.emit(workspaceManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    owner.address,
                    ACTION.MEMBER_REMOVED,
                    TARGET.MEMBER,
                    0,
                    member.address,
                    0,
                    0,
                    "Member removed from workspace"
                );
        });
    });

    // ============================================
    // 5. MEMBER LEAVES WORKSPACE
    // ============================================

    describe("MemberLeft Activity", function () {

        it("Should record the member who left", async function () {

            const {
                workspaceManager,
                member,
                workspaceId,
            } = await loadFixture(workspaceFixture);

            await expect(
                workspaceManager
                    .connect(member)
                    .leaveWorkspace(workspaceId)
            )
                .to.emit(workspaceManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    member.address,
                    ACTION.MEMBER_LEFT,
                    TARGET.MEMBER,
                    0,
                    member.address,
                    0,
                    0,
                    "Member left workspace"
                );
        });
    });

    // ============================================
    // 6. UPDATE MEMBER ROLE
    // ============================================

    describe("MemberRoleUpdated Activity", function () {

        it("Should record old role and new role", async function () {

            const {
                workspaceManager,
                owner,
                member,
                workspaceId,
            } = await loadFixture(workspaceFixture);

            await expect(
                workspaceManager
                    .connect(owner)
                    .updateMemberRole(
                        workspaceId,
                        member.address,
                        ROLE.ADMIN
                    )
            )
                .to.emit(workspaceManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    owner.address,
                    ACTION.MEMBER_ROLE_UPDATED,
                    TARGET.MEMBER,
                    0,
                    member.address,
                    ROLE.MEMBER,
                    ROLE.ADMIN,
                    "Member role updated"
                );
        });
    });

    // ============================================
    // 7. TRANSFER OWNERSHIP
    // ============================================

    describe("OwnershipTransferred Activity", function () {

        it("Should record old owner, new owner and role change", async function () {

            const {
                workspaceManager,
                owner,
                member,
                workspaceId,
            } = await loadFixture(workspaceFixture);

            await expect(
                workspaceManager
                    .connect(owner)
                    .transferOwnership(
                        workspaceId,
                        member.address
                    )
            )
                .to.emit(workspaceManager, "ActivityRecorded")
                .withArgs(
                    workspaceId,
                    owner.address,
                    ACTION.OWNERSHIP_TRANSFERRED,
                    TARGET.MEMBER,
                    0,
                    member.address,
                    ROLE.MEMBER,
                    ROLE.OWNER,
                    "Workspace ownership transferred"
                );
        });
    });
});

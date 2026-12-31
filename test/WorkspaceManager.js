
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("WorkspaceManager", function () {
    let manager;
    let alice;
    let bob;
    let charlie;
    let david;

    const NONE = 0;
    const MEMBER = 1;
    const ADMIN = 2;
    const OWNER = 3;

    beforeEach(async function () {
        [alice, bob, charlie, david] =
            await ethers.getSigners();

        manager = await ethers.deployContract(
            "WorkspaceManager"
        );

        await manager.waitForDeployment();
    });

    // 1. CREATE WORKSPACE
    describe("Create Workspace", function () {
        it("Tao Workspace thanh cong", async function () {
            await manager.connect(alice).createWorkspace(
                "Blockchain Project"
            );

            const workspace = await manager
                .connect(alice)
                .getWorkspace(1);

            expect(workspace.name).to.equal(
                "Blockchain Project"
            );

            expect(workspace.owner).to.equal(alice.address);
        });

        it("Nguoi tao tro thanh Owner", async function () {
            await manager.connect(alice).createWorkspace("Team A");

            const role = await manager.getMemberRole(
                1,
                alice.address
            );

            expect(role).to.equal(OWNER);
        });

        it("Tu choi ten Workspace rong", async function () {
            await expect(
                manager.connect(alice).createWorkspace("")
            ).to.be.revertedWith(
                "Workspace name cannot be empty"
            );
        });

        it("Phat event WorkspaceCreated", async function () {
            await expect(
                manager.connect(alice).createWorkspace("Team A")
            ).to.emit(manager, "WorkspaceCreated");
        });
    });

    // 2. ADD MEMBER
    describe("Add Member", function () {
        beforeEach(async function () {
            await manager.connect(alice).createWorkspace("Team A");
        });

        it("Owner them Admin", async function () {
            await manager.connect(alice).addMember(
                1,
                bob.address,
                ADMIN
            );

            const role = await manager.getMemberRole(
                1,
                bob.address
            );

            expect(role).to.equal(ADMIN);
        });

        it("Owner them Member", async function () {
            await manager.connect(alice).addMember(
                1,
                charlie.address,
                MEMBER
            );

            const role = await manager.getMemberRole(
                1,
                charlie.address
            );

            expect(role).to.equal(MEMBER);
        });

        it("Admin duoc them Member", async function () {
            await manager.connect(alice).addMember(
                1,
                bob.address,
                ADMIN
            );

            await manager.connect(bob).addMember(
                1,
                charlie.address,
                MEMBER
            );

            expect(
                await manager.getMemberRole(1, charlie.address)
            ).to.equal(MEMBER);
        });

        it("Admin khong duoc them Admin", async function () {
            await manager.connect(alice).addMember(
                1,
                bob.address,
                ADMIN
            );

            await expect(
                manager.connect(bob).addMember(
                    1,
                    charlie.address,
                    ADMIN
                )
            ).to.be.revertedWith(
                "Admin cannot add another admin"
            );
        });

        it("Member khong duoc them nguoi khac", async function () {
            await manager.connect(alice).addMember(
                1,
                charlie.address,
                MEMBER
            );

            await expect(
                manager.connect(charlie).addMember(
                    1,
                    david.address,
                    MEMBER
                )
            ).to.be.revertedWith("Not authorized");
        });

        it("Khong cho them thanh vien trung lap", async function () {
            await manager.connect(alice).addMember(
                1,
                bob.address,
                MEMBER
            );

            await expect(
                manager.connect(alice).addMember(
                    1,
                    bob.address,
                    MEMBER
                )
            ).to.be.revertedWith(
                "Member already exists"
            );
        });
    });

    // 3. UPDATE ROLE
    describe("Update Role", function () {
        beforeEach(async function () {
            await manager.connect(alice).createWorkspace("Team A");

            await manager.connect(alice).addMember(
                1,
                bob.address,
                ADMIN
            );
        });

        it("Owner thay doi Admin thanh Member", async function () {
            await manager.connect(alice).updateMemberRole(
                1,
                bob.address,
                MEMBER
            );

            expect(
                await manager.getMemberRole(1, bob.address)
            ).to.equal(MEMBER);
        });

        it("Admin khong duoc thay doi Role", async function () {
            await expect(
                manager.connect(bob).updateMemberRole(
                    1,
                    alice.address,
                    MEMBER
                )
            ).to.be.revertedWith(
                "Only workspace owner"
            );
        });

        it("Khong cho Owner tu thay doi quyen", async function () {
            await expect(
                manager.connect(alice).updateMemberRole(
                    1,
                    alice.address,
                    MEMBER
                )
            ).to.be.revertedWith(
                "Cannot change own role"
            );
        });
    });

    // 4. REMOVE MEMBER
    describe("Remove Member", function () {
        beforeEach(async function () {
            await manager.connect(alice).createWorkspace("Team A");

            await manager.connect(alice).addMember(
                1,
                bob.address,
                ADMIN
            );

            await manager.connect(alice).addMember(
                1,
                charlie.address,
                MEMBER
            );
        });

        it("Owner xoa Member", async function () {
            await manager.connect(alice).removeMember(
                1,
                charlie.address
            );

            expect(
                await manager.isMember(1, charlie.address)
            ).to.equal(false);
        });

        it("Admin xoa Member", async function () {
            await manager.connect(bob).removeMember(
                1,
                charlie.address
            );

            expect(
                await manager.isMember(1, charlie.address)
            ).to.equal(false);
        });

        it("Admin khong duoc xoa Owner", async function () {
            await expect(
                manager.connect(bob).removeMember(
                    1,
                    alice.address
                )
            ).to.be.revertedWith(
                "Cannot remove workspace owner"
            );
        });

        it("Admin khong duoc xoa Admin khac", async function () {
            await expect(
                manager.connect(bob).removeMember(
                    1,
                    bob.address
                )
            ).to.be.revertedWith(
                "Cannot remove workspace owner"
            );
        });

        it("Member khong duoc xoa thanh vien", async function () {
            await expect(
                manager.connect(charlie).removeMember(
                    1,
                    bob.address
                )
            ).to.be.revertedWith("Not authorized");
        });
    });

    // 5. LEAVE WORKSPACE
    describe("Leave Workspace", function () {
        beforeEach(async function () {
            await manager.connect(alice).createWorkspace("Team A");

            await manager.connect(alice).addMember(
                1,
                bob.address,
                MEMBER
            );
        });

        it("Member co the roi Workspace", async function () {
            await manager.connect(bob).leaveWorkspace(1);

            expect(
                await manager.isMember(1, bob.address)
            ).to.equal(false);
        });

        it("Owner khong the tu roi Workspace", async function () {
            await expect(
                manager.connect(alice).leaveWorkspace(1)
            ).to.be.revertedWith(
                "Owner cannot leave workspace"
            );
        });
    });

    // 6. TRANSFER OWNERSHIP
    describe("Transfer Ownership", function () {
        beforeEach(async function () {
            await manager.connect(alice).createWorkspace("Team A");

            await manager.connect(alice).addMember(
                1,
                bob.address,
                ADMIN
            );
        });

        it("Chuyen quyen Owner cho Bob", async function () {
            await manager.connect(alice).transferOwnership(
                1,
                bob.address
            );

            const workspace = await manager
                .connect(bob)
                .getWorkspace(1);

            expect(workspace.owner).to.equal(bob.address);

            expect(
                await manager.getMemberRole(1, bob.address)
            ).to.equal(OWNER);

            expect(
                await manager.getMemberRole(1, alice.address)
            ).to.equal(ADMIN);
        });

        it("Khong cho chuyen Owner cho nguoi ngoai", async function () {
            await expect(
                manager.connect(alice).transferOwnership(
                    1,
                    charlie.address
                )
            ).to.be.revertedWith(
                "New owner must be a member"
            );
        });

        it("Admin khong duoc chuyen quyen Owner", async function () {
            await expect(
                manager.connect(bob).transferOwnership(
                    1,
                    alice.address
                )
            ).to.be.revertedWith(
                "Only workspace owner"
            );
        });
    });

    // 7. WORKSPACE DATA
    describe("Workspace Data", function () {
        beforeEach(async function () {
            await manager.connect(alice).createWorkspace("Team A");

            await manager.connect(alice).addMember(
                1,
                bob.address,
                MEMBER
            );

            await manager.connect(alice).addMember(
                1,
                charlie.address,
                ADMIN
            );
        });

        it("Lay danh sach thanh vien", async function () {
            const members = await manager
                .connect(alice)
                .getMembers(1, 0, 10);

            expect(members.length).to.equal(3);
        });

        it("Lay so luong thanh vien", async function () {
            expect(
                await manager.connect(alice).getMemberCount(1)
            ).to.equal(3);
        });

        it("Lay Workspace cua nguoi dung", async function () {
            const ids = await manager
                .connect(bob)
                .getMyWorkspaces();

            expect(ids.length).to.equal(1);
            expect(ids[0]).to.equal(1);
        });

        it("Nguoi ngoai khong duoc xem Workspace", async function () {
            await expect(
                manager.connect(david).getWorkspace(1)
            ).to.be.revertedWith(
                "Not a workspace member"
            );
        });

        it("Phan trang thanh vien", async function () {
            const members = await manager
                .connect(alice)
                .getMembers(1, 1, 2);

            expect(members.length).to.equal(2);
        });

        it("Khong cho gioi han phan trang lon hon 100", async function () {
            await expect(
                manager.connect(alice).getMembers(1, 0, 101)
            ).to.be.revertedWith("Invalid page size");
        });
    });

    // 8. UPDATE WORKSPACE
    describe("Update Workspace", function () {
        beforeEach(async function () {
            await manager.connect(alice).createWorkspace("Old Name");
        });

        it("Owner doi ten Workspace", async function () {
            await manager.connect(alice).updateWorkspaceName(
                1,
                "New Name"
            );

            const workspace = await manager.getWorkspace(1);

            expect(workspace.name).to.equal("New Name");
        });

        it("Tu choi Member doi ten Workspace", async function () {
            await manager.connect(alice).addMember(
                1,
                bob.address,
                MEMBER
            );

            await expect(
                manager.connect(bob).updateWorkspaceName(
                    1,
                    "New Name"
                )
            ).to.be.revertedWith("Not authorized");
        });
    });
});

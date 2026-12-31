
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract WorkspaceManager {

    // ============================================
    // 1. ENUMS
    // ============================================

    enum Role {
        None,
        Member,
        Admin,
        Owner
    }

    // ============================================
    // 2. STRUCTS
    // ============================================

    struct Workspace {
        uint256 id;
        string name;
        address owner;
        uint256 createdAt;
    }

    // ============================================
    // 3. STORAGE
    // ============================================

    uint256 private nextWorkspaceId = 1;

    mapping(uint256 => Workspace) private workspaces;

    mapping(uint256 => mapping(address => Role))
        private memberRoles;

    mapping(uint256 => address[]) private workspaceMembers;

    mapping(uint256 => mapping(address => uint256))
        private memberIndexPlusOne;

    mapping(address => uint256[]) private userWorkspaces;

    mapping(address => mapping(uint256 => uint256))
        private userWorkspaceIndexPlusOne;

    // ============================================
    // 4. EXISTING EVENTS
    // ============================================

    event WorkspaceCreated(
        uint256 indexed workspaceId,
        address indexed owner,
        string name
    );

    event WorkspaceUpdated(
        uint256 indexed workspaceId,
        string newName
    );

    event MemberAdded(
        uint256 indexed workspaceId,
        address indexed member,
        Role role
    );

    event MemberRemoved(
        uint256 indexed workspaceId,
        address indexed member
    );

    event MemberRoleUpdated(
        uint256 indexed workspaceId,
        address indexed member,
        Role newRole
    );

    event MemberLeft(
        uint256 indexed workspaceId,
        address indexed member
    );

    event OwnershipTransferred(
        uint256 indexed workspaceId,
        address indexed oldOwner,
        address indexed newOwner
    );

    // ============================================
    // 5. ACTIVITY HISTORY
    // ============================================

    /*
        Action:
        1 = WorkspaceCreated
        2 = WorkspaceRenamed
        3 = MemberAdded
        4 = MemberRemoved
        5 = MemberLeft
        6 = MemberRoleUpdated
        7 = OwnershipTransferred

        TargetType:
        1 = Workspace
        2 = Member
        3 = Task (reserved for WorkspaceTaskManager)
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
    // 6. MODIFIERS
    // ============================================

    modifier workspaceExists(uint256 workspaceId) {
        require(
            workspaces[workspaceId].owner != address(0),
            "Workspace does not exist"
        );
        _;
    }

    modifier onlyWorkspaceOwner(uint256 workspaceId) {
        require(
            workspaces[workspaceId].owner == msg.sender,
            "Only workspace owner"
        );
        _;
    }

    modifier onlyAdminOrOwner(uint256 workspaceId) {
        Role role = memberRoles[workspaceId][msg.sender];

        require(
            role == Role.Owner || role == Role.Admin,
            "Not authorized"
        );
        _;
    }

    modifier onlyWorkspaceMember(uint256 workspaceId) {
        require(
            memberRoles[workspaceId][msg.sender] != Role.None,
            "Not a workspace member"
        );
        _;
    }

    // ============================================
    // 7. CREATE WORKSPACE
    // ============================================

    function createWorkspace(
        string calldata name
    ) external returns (uint256) {

        require(
            bytes(name).length > 0,
            "Workspace name cannot be empty"
        );

        require(
            bytes(name).length <= 80,
            "Workspace name too long"
        );

        uint256 workspaceId = nextWorkspaceId++;

        workspaces[workspaceId] = Workspace({
            id: workspaceId,
            name: name,
            owner: msg.sender,
            createdAt: block.timestamp
        });

        memberRoles[workspaceId][msg.sender] = Role.Owner;

        workspaceMembers[workspaceId].push(msg.sender);

        memberIndexPlusOne[workspaceId][msg.sender] = 1;

        userWorkspaces[msg.sender].push(workspaceId);

        userWorkspaceIndexPlusOne[msg.sender][workspaceId] =
            userWorkspaces[msg.sender].length;

        // Existing event
        emit WorkspaceCreated(
            workspaceId,
            msg.sender,
            name
        );

        // Activity history
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            1,
            1,
            workspaceId,
            msg.sender,
            0,
            0,
            "Workspace created"
        );

        return workspaceId;
    }

    // ============================================
    // 8. ADD MEMBER
    // ============================================

    function addMember(
        uint256 workspaceId,
        address member,
        Role role
    )
        external
        workspaceExists(workspaceId)
        onlyAdminOrOwner(workspaceId)
    {
        require(
            member != address(0),
            "Invalid member address"
        );

        require(
            role == Role.Member || role == Role.Admin,
            "Invalid member role"
        );

        require(
            memberRoles[workspaceId][member] == Role.None,
            "Member already exists"
        );

        if (memberRoles[workspaceId][msg.sender] == Role.Admin) {
            require(
                role == Role.Member,
                "Admin cannot add another admin"
            );
        }

        memberRoles[workspaceId][member] = role;

        workspaceMembers[workspaceId].push(member);

        memberIndexPlusOne[workspaceId][member] =
            workspaceMembers[workspaceId].length;

        userWorkspaces[member].push(workspaceId);

        userWorkspaceIndexPlusOne[member][workspaceId] =
            userWorkspaces[member].length;

        // Existing event
        emit MemberAdded(workspaceId, member, role);

        // Activity history
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            3,
            2,
            0,
            member,
            0,
            uint256(role),
            "Member added to workspace"
        );
    }

    // ============================================
    // 9. UPDATE MEMBER ROLE
    // ============================================

    function updateMemberRole(
        uint256 workspaceId,
        address member,
        Role newRole
    )
        external
        workspaceExists(workspaceId)
        onlyWorkspaceOwner(workspaceId)
    {
        require(
            memberRoles[workspaceId][member] != Role.None,
            "Member does not exist"
        );

        require(
            member != msg.sender,
            "Cannot change own role"
        );

        require(
            newRole == Role.Member || newRole == Role.Admin,
            "Invalid new role"
        );

        Role oldRole = memberRoles[workspaceId][member];

        memberRoles[workspaceId][member] = newRole;

        // Existing event
        emit MemberRoleUpdated(
            workspaceId,
            member,
            newRole
        );

        // Activity history
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            6,
            2,
            0,
            member,
            uint256(oldRole),
            uint256(newRole),
            "Member role updated"
        );
    }

    // ============================================
    // 10. INTERNAL REMOVE MEMBER
    // ============================================

    function _removeMember(
        uint256 workspaceId,
        address member
    ) private {

        uint256 memberIndex =
            memberIndexPlusOne[workspaceId][member] - 1;

        uint256 lastMemberIndex =
            workspaceMembers[workspaceId].length - 1;

        if (memberIndex != lastMemberIndex) {

            address lastMember =
                workspaceMembers[workspaceId][lastMemberIndex];

            workspaceMembers[workspaceId][memberIndex] = lastMember;

            memberIndexPlusOne[workspaceId][lastMember] =
                memberIndex + 1;
        }

        workspaceMembers[workspaceId].pop();

        delete memberIndexPlusOne[workspaceId][member];
        delete memberRoles[workspaceId][member];

        uint256 workspaceIndex =
            userWorkspaceIndexPlusOne[member][workspaceId] - 1;

        uint256 lastWorkspaceIndex =
            userWorkspaces[member].length - 1;

        if (workspaceIndex != lastWorkspaceIndex) {

            uint256 lastWorkspace =
                userWorkspaces[member][lastWorkspaceIndex];

            userWorkspaces[member][workspaceIndex] = lastWorkspace;

            userWorkspaceIndexPlusOne[member][lastWorkspace] =
                workspaceIndex + 1;
        }

        userWorkspaces[member].pop();

        delete userWorkspaceIndexPlusOne[member][workspaceId];
    }

    // ============================================
    // 11. REMOVE MEMBER
    // ============================================

    function removeMember(
        uint256 workspaceId,
        address member
    )
        external
        workspaceExists(workspaceId)
        onlyAdminOrOwner(workspaceId)
    {
        require(
            memberRoles[workspaceId][member] != Role.None,
            "Member does not exist"
        );

        require(
            member != workspaces[workspaceId].owner,
            "Cannot remove workspace owner"
        );

        require(
            member != msg.sender,
            "Cannot remove workspace owner"
        );

        if (memberRoles[workspaceId][msg.sender] == Role.Admin) {
            require(
                memberRoles[workspaceId][member] == Role.Member,
                "Admin can only remove members"
            );
        }

        _removeMember(workspaceId, member);

        // Existing event
        emit MemberRemoved(workspaceId, member);

        // Activity history
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            4,
            2,
            0,
            member,
            0,
            0,
            "Member removed from workspace"
        );
    }

    // ============================================
    // 12. LEAVE WORKSPACE
    // ============================================

    function leaveWorkspace(
        uint256 workspaceId
    )
        external
        workspaceExists(workspaceId)
        onlyWorkspaceMember(workspaceId)
    {
        require(
            msg.sender != workspaces[workspaceId].owner,
            "Owner cannot leave workspace"
        );

        _removeMember(workspaceId, msg.sender);

        // Existing event
        emit MemberLeft(workspaceId, msg.sender);

        // Activity history
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            5,
            2,
            0,
            msg.sender,
            0,
            0,
            "Member left workspace"
        );
    }

    // ============================================
    // 13. UPDATE WORKSPACE NAME
    // ============================================

    function updateWorkspaceName(
        uint256 workspaceId,
        string calldata newName
    )
        external
        workspaceExists(workspaceId)
        onlyAdminOrOwner(workspaceId)
    {
        require(
            bytes(newName).length > 0,
            "Name cannot be empty"
        );

        require(
            bytes(newName).length <= 80,
            "Name too long"
        );

        string memory oldName = workspaces[workspaceId].name;

        workspaces[workspaceId].name = newName;

        // Existing event
        emit WorkspaceUpdated(
            workspaceId,
            newName
        );

        // Activity history
        emit ActivityRecorded(
            workspaceId,
            msg.sender,
            2,
            1,
            workspaceId,
            address(0),
            0,
            0,
            string.concat(
                "Workspace renamed from ",
                oldName,
                " to ",
                newName
            )
        );
    }

    // ============================================
    // 14. TRANSFER OWNERSHIP
    // ============================================

    function transferOwnership(
        uint256 workspaceId,
        address newOwner
    )
        external
        workspaceExists(workspaceId)
        onlyWorkspaceOwner(workspaceId)
    {
        require(
            newOwner != address(0),
            "Invalid new owner"
        );

        require(
            newOwner != msg.sender,
            "Already the owner"
        );

        require(
            memberRoles[workspaceId][newOwner] != Role.None,
            "New owner must be a member"
        );

        address oldOwner = msg.sender;
        Role oldNewOwnerRole = memberRoles[workspaceId][newOwner];

        memberRoles[workspaceId][newOwner] = Role.Owner;
        memberRoles[workspaceId][oldOwner] = Role.Admin;

        workspaces[workspaceId].owner = newOwner;

        // Existing event
        emit OwnershipTransferred(
            workspaceId,
            oldOwner,
            newOwner
        );

        // Activity history
        emit ActivityRecorded(
    workspaceId,
    msg.sender,
    7,
    2,
    0,
    newOwner,
    uint256(oldNewOwnerRole),
    uint256(Role.Owner),
    "Workspace ownership transferred"
);
    }

    // ============================================
    // 15. GET WORKSPACE
    // ============================================

    function getWorkspace(
        uint256 workspaceId
    )
        external
        view
        workspaceExists(workspaceId)
        onlyWorkspaceMember(workspaceId)
        returns (Workspace memory)
    {
        return workspaces[workspaceId];
    }

    // ============================================
    // 16. GET MEMBER ROLE
    // ============================================

    function getMemberRole(
        uint256 workspaceId,
        address member
    )
        external
        view
        workspaceExists(workspaceId)
        returns (Role)
    {
        return memberRoles[workspaceId][member];
    }

    // ============================================
    // 17. CHECK MEMBER
    // ============================================

    function isMember(
        uint256 workspaceId,
        address member
    )
        external
        view
        workspaceExists(workspaceId)
        returns (bool)
    {
        return memberRoles[workspaceId][member] != Role.None;
    }

    // ============================================
    // 18. GET MEMBER COUNT
    // ============================================

    function getMemberCount(
        uint256 workspaceId
    )
        external
        view
        workspaceExists(workspaceId)
        onlyWorkspaceMember(workspaceId)
        returns (uint256)
    {
        return workspaceMembers[workspaceId].length;
    }

    // ============================================
    // 19. GET MEMBERS WITH PAGINATION
    // ============================================

    function getMembers(
        uint256 workspaceId,
        uint256 offset,
        uint256 limit
    )
        external
        view
        workspaceExists(workspaceId)
        onlyWorkspaceMember(workspaceId)
        returns (address[] memory)
    {
        require(
            limit > 0 && limit <= 100,
            "Invalid page size"
        );

        address[] storage members =
            workspaceMembers[workspaceId];

        uint256 total = members.length;

        if (offset >= total) {
            return new address[](0);
        }

        uint256 end = offset + limit;

        if (end > total) {
            end = total;
        }

        address[] memory result =
            new address[](end - offset);

        for (uint256 i = offset; i < end; i++) {
            result[i - offset] = members[i];
        }

        return result;
    }

    // ============================================
    // 20. GET MY WORKSPACES
    // ============================================

    function getMyWorkspaces()
        external
        view
        returns (uint256[] memory)
    {
        return userWorkspaces[msg.sender];
    }
}

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TodoList", function () {
  let todo, alice, bob;

  beforeEach(async () => {
    [alice, bob] = await ethers.getSigners();
    todo = await ethers.deployContract("TodoList");
  });

  it("tạo task và đọc lại", async () => {
    await todo.connect(alice).createTask("Học Solidity");
    const tasks = await todo.connect(alice).getMyTasks();
    expect(tasks.length).to.equal(1);
    expect(tasks[0].content).to.equal("Học Solidity");
    expect(tasks[0].completed).to.equal(false);
  });

  it("đánh dấu hoàn thành", async () => {
    await todo.connect(alice).createTask("A");
    await todo.connect(alice).toggleTask(0);
    expect((await todo.connect(alice).getMyTasks())[0].completed).to.equal(true);
  });

  it("task của mỗi ví tách biệt", async () => {
    await todo.connect(alice).createTask("Của Alice");
    expect((await todo.connect(bob).getMyTasks()).length).to.equal(0);
  });

  it("từ chối nội dung rỗng", async () => {
    await expect(todo.createTask("")).to.be.revertedWith("Noi dung khong duoc rong");
  });
});
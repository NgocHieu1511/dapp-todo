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

  it("đếm ký tự Unicode thay vì byte UTF-8", async () => {
    await todo.createTask("é".repeat(280));
    const tasks = await todo.getMyTasks();
    expect(tasks.length).to.equal(1);
  });

  it("từ chối task dài hơn 280 ký tự Unicode", async () => {
    await expect(todo.createTask("é".repeat(281))).to.be.revertedWith("Toi da 280 ky tu");
  });

  it("sửa nội dung task", async () => {
    await todo.connect(alice).createTask("Nội dung cũ");
    await todo.connect(alice).updateTask(0, "Nội dung mới");
    const tasks = await todo.connect(alice).getMyTasks();
    expect(tasks[0].content).to.equal("Nội dung mới");
  });

  it("từ chối sửa task bằng nội dung rỗng", async () => {
    await todo.connect(alice).createTask("Nội dung cũ");
    await expect(todo.connect(alice).updateTask(0, "")).to.be.revertedWith("Noi dung khong duoc rong");
  });

  it("từ chối sửa task đã xóa", async () => {
    await todo.connect(alice).createTask("Nội dung cũ");
    await todo.connect(alice).deleteTask(0);
    await expect(todo.connect(alice).updateTask(0, "Nội dung mới")).to.be.revertedWith("Task da bi xoa");
  });
});
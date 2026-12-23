import test from "node:test";import assert from "node:assert/strict";import {margin,roles} from "../lib/core.js";
const values={price:25,shipping:5,grams:200,kg:15,hours:2,hourly:1,pack:1,postage:5,labor:2,other:0,fees:10,fixed:1};
test("seven roles",()=>assert.equal(Object.keys(roles).length,7));
test("margin accounts for shipping, material, machine, labor and fees",()=>{let r=margin(values);assert.equal(r.gross,30);assert.equal(r.cost,17);assert.equal(r.profit,13);assert.equal(r.perHour,6.5)});
test("reject negative input",()=>assert.throws(()=>margin({...values,grams:-1})));
test("zero print hours",()=>assert.equal(margin({...values,hours:0}).perHour,null));

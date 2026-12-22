/* eslint-disable react/display-name */
import React from "react";
import { render, screen, act } from "@testing-library/react";
import { Router } from "react-router-dom";
import { createMemoryHistory } from "history";
import Applications from "./index";

jest.mock("react-redux", () => ({
  useSelector: (selector) => selector({ user: { accountType: "individual" } }),
}));
jest.mock("components/Common/Breadcrumb", () => () => null);
jest.mock("../Common/ClientTable", () => ({
  __esModule: true,
  default: () => null,
  STATUS_LABELS: {},
}));

const activeTab = () =>
  document.querySelector(".app-tabs .nav-link.active").textContent;

const renderAt = (state) => {
  const history = createMemoryHistory({
    initialEntries: [{ pathname: "/client/applications", state }],
  });
  render(
    <Router history={history}>
      <Applications />
    </Router>,
  );
  return history;
};

test("defaults to mayors tab without state", () => {
  renderAt(undefined);
  expect(activeTab()).toBe("MAYORS CERTIFICATE");
});

test("opens tab passed in location state", () => {
  renderAt({ tab: "good_moral" });
  expect(activeTab()).toBe("GOOD MORAL");
});

test("switches tab when pushed again while on the page", () => {
  const history = renderAt({ tab: "good_moral" });
  act(() => history.push("/client/applications", { tab: "parade" }));
  expect(activeTab()).toBe("PARADE");
});

test("ignores unknown tab", () => {
  renderAt({ tab: "bogus" });
  expect(activeTab()).toBe("MAYORS CERTIFICATE");
});

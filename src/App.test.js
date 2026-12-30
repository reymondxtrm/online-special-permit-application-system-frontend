import React from "react";
import { render, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "app/store";
import App from "./App";

// No realtime connections in tests.
jest.mock("pusher-js", () => jest.fn().mockImplementation(() => ({})));
jest.mock("laravel-echo", () => jest.fn().mockImplementation(() => ({})));
jest.mock("components/Notifications", () => () => null);

test("sends a logged out visitor from an admin page to home", async () => {
  window.history.pushState({}, "", "/admin/analytics");
  render(
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  );
  await waitFor(() => expect(window.location.pathname).toBe("/home"));
});

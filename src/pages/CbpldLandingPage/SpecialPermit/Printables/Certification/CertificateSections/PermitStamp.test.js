import React from "react";
import { render, screen } from "@testing-library/react";
import PermitStamp from "./PermitStamp";

it("stamps the given date, not the current time", () => {
  render(
    <PermitStamp
      orNo="123"
      ORDate="2025-10-01"
      dateIssued="2025-10-02 14:05:00"
      approvedBy="Admin"
    />,
  );
  expect(screen.getByText(/10\/02\/2025 02:05 PM by: Admin/)).toBeInTheDocument();
});

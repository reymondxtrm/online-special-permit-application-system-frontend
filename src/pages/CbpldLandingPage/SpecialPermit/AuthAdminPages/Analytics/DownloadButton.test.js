import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSelector } from "react-redux";
import axios from "axios";
import * as XLSX from "xlsx";
import DownloadButton from "./DownloadButton";

jest.mock("axios", () => jest.fn());
jest.mock("react-redux", () => ({ useSelector: jest.fn() }));
jest.mock("xlsx", () => ({
  ...jest.requireActual("xlsx"),
  writeFile: jest.fn(),
}));

const permit = {
  sequence: 1,
  control_number: "CN-1",
  parsed_duration: "00:10:00",
};

beforeEach(() => {
  axios.mockReset();
  XLSX.writeFile.mockReset();
});

test.each(["Good Moral", "Mayors Permit", "Occupational Permit", "Event"])(
  "%s downloads as .xlsx with rows aligned to the headings",
  async (label) => {
    useSelector.mockImplementation((select) =>
      select({
        specialPermitAdmin: {
          filter_type: { value: 2, label },
          filter_date_from: "2026-12-01",
          filter_date_to: "2026-12-31",
        },
      }),
    );
    axios.mockResolvedValue({
      data: { permits: [permit], average_duration: "00:20:00" },
    });

    render(<DownloadButton />);
    userEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(XLSX.writeFile).toHaveBeenCalled());

    expect(axios.mock.calls[0][0].params).not.toHaveProperty("format");
    const [workbook, fileName] = XLSX.writeFile.mock.calls[0];
    expect(fileName).toBe("SPECIAL PERMIT REPORT 2026-12-01 - 2026-12-31.xlsx");

    const rows = XLSX.utils.sheet_to_json(workbook.Sheets.Sheet1, {
      header: 1,
    });
    const header = rows.find((row) => row.includes("Control No"));
    const [row, average] = rows.slice(rows.indexOf(header) + 1);
    expect(row[header.indexOf("Control No")]).toBe("CN-1");
    expect(row[header.length - 1]).toBe("00:10:00");
    expect(average[header.length - 1]).toBe("00:20:00");
  },
);

import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import axios from "axios";
import GoodMoralModal from "./GoodMoralModal";

const mockSubmit = jest.fn();
jest.mock("axios");
jest.mock("hooks/Common/useSubmit", () => () => mockSubmit);
jest.mock("hooks/Common/useGetImage", () => () => ({
  currentImage: null,
  getImageHandle: jest.fn(),
  isFetching: false,
}));
jest.mock("hooks/Common/useImageCompressor", () => () => ({
  isCompressing: false,
  errors: {},
  handleImageChange: jest.fn(),
}));
jest.mock("react-simple-image-viewer", () => () => null);

const mockGet = (exemptedCases) => {
  axios.get.mockImplementation((url) => {
    if (url === "api/get-purpose")
      return Promise.resolve({ data: [{ id: 3, name: "Local Employment" }] });
    if (url === "api/client/get/exempted-cases")
      return Promise.resolve({ data: exemptedCases });
    return Promise.resolve({ data: {} });
  });
};

const renderModal = async () => {
  await act(async () => {
    render(
      <GoodMoralModal
        openModal
        toggleModal={() => {}}
        toggleRefresh={() => {}}
        isUpdate={false}
      />
    );
  });
};

const click = (el) => act(async () => fireEvent.click(el));
const exemptedBox = () => screen.getByRole("checkbox", { name: "Exempted" });

const pickOption = async (placeholder, label) => {
  fireEvent.keyDown(screen.getByText(placeholder), { key: "ArrowDown" });
  await click(await screen.findByText(label));
};

const fillRequired = async () => {
  await pickOption("Select a purpose", "Local Employment");
  const pdf = new File(["x"], "doc.pdf", { type: "application/pdf" });
  for (const name of [
    "Police Clearance",
    "Community Tax Certificate",
    "Barangay Clearance",
    "Fiscal Clearance",
    "Court Clearance",
  ]) {
    const row = screen
      .getByRole("button", { name: `Upload ${name}` })
      .closest(".pf-doc-row");
    await act(async () => {
      fireEvent.change(row.querySelector("input[type=file]"), {
        target: { files: [pdf] },
      });
    });
  }
  // privacy consent checkbox (outside the form)
  await click(screen.getAllByRole("checkbox").at(-1));
};

const submit = () => click(screen.getByRole("button", { name: "Submit request" }));

beforeEach(() => {
  mockSubmit.mockReset();
});

describe("GoodMoralModal exemption toggle", () => {
  it("hides the Exempted toggle when no exempted cases exist", async () => {
    mockGet([]);
    await renderModal();
    expect(screen.queryByRole("checkbox", { name: "Exempted" })).toBeNull();
  });

  it("shows dropdown only while Exempted is checked", async () => {
    mockGet([{ id: 9, name: "Senior Citizen" }]);
    await renderModal();
    expect(screen.queryByText(/Exempted Cases/)).toBeNull();
    await click(exemptedBox());
    expect(screen.getByText(/Exempted Cases/)).toBeInTheDocument();
    await click(exemptedBox());
    expect(screen.queryByText(/Exempted Cases/)).toBeNull();
  });

  it("clears the chosen case when Exempted is unchecked", async () => {
    mockGet([{ id: 9, name: "Senior Citizen" }]);
    await renderModal();
    await click(exemptedBox());
    await pickOption("Select...", "Senior Citizen");
    expect(screen.getByText(/Proof of exemption/)).toBeInTheDocument();
    await click(exemptedBox());
    await click(exemptedBox());
    expect(screen.queryByText("Senior Citizen")).toBeNull();
    expect(screen.queryByText(/Proof of exemption/)).toBeNull();
  });

  it("blocks submit when Exempted is checked without a case", async () => {
    mockGet([{ id: 9, name: "Senior Citizen" }]);
    await renderModal();
    await fillRequired();
    await click(exemptedBox());
    await submit();
    expect(mockSubmit).not.toHaveBeenCalled();
    expect(
      await screen.findByText("Exempted case is required")
    ).toBeInTheDocument();
  });

  it("sends exemption_id null when Exempted is unchecked", async () => {
    mockGet([{ id: 9, name: "Senior Citizen" }]);
    await renderModal();
    await fillRequired();
    await submit();
    expect(mockSubmit).toHaveBeenCalledTimes(1);
    const [req] = mockSubmit.mock.calls[0];
    expect(req.url).toBe("api/client/special-permit/good-moral");
    expect(req.params.get("exemption_id")).toBe("null");
  });
});

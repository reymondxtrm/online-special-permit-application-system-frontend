import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import axios from "axios";
import Swal from "sweetalert2";
import AmountModal from "./AmountModal";

const mockSubmit = jest.fn();
jest.mock("axios");
jest.mock("sweetalert2", () => ({ fire: jest.fn() }));
jest.mock("hooks/Common/useSubmit", () => () => mockSubmit);
jest.mock("react-simple-image-viewer", () => () => null);

const exemptions = [{ id: 7, ordinance: "Ordinance No. 123" }];

const renderModal = async (props = {}) => {
  const toggleModal = jest.fn();
  await act(async () => {
    render(
      <AmountModal
        openModal
        toggleModal={toggleModal}
        toggleRefresh={() => {}}
        applicationId={42}
        permitType="event"
        {...props}
      />,
    );
  });
  return {
    toggleModal,
    amount: screen.getByLabelText("Amount"),
    exempted: screen.getByRole("checkbox", { name: /exempted/i }),
  };
};

const click = (el) => act(async () => fireEvent.click(el));
const save = () => click(screen.getByRole("button", { name: "Save" }));
const pickExemption = async () => {
  fireEvent.keyDown(screen.getByText("Select ordinance..."), {
    key: "ArrowDown",
  });
  await click(await screen.findByText("Ordinance No. 123"));
};

beforeEach(() => {
  mockSubmit.mockReset();
  Swal.fire.mockReset();
  axios.get.mockResolvedValue({ data: exemptions });
});

describe("AmountModal", () => {
  it("loads exemptions for the permit type when opened", async () => {
    await renderModal({ permitType: "motorcade" });
    expect(axios.get).toHaveBeenCalledWith(
      "api/admin/get/exempted-cases/admin",
      { params: { permit_type: "motorcade" } },
    );
  });

  it("shows Event Type only for event permits", async () => {
    await renderModal({ permitType: "mayors_permit" });
    expect(screen.queryByLabelText("Event Type")).toBeNull();
  });

  it("hides the exemption dropdown until Exempted is on", async () => {
    const { exempted } = await renderModal();
    expect(screen.queryByText("Select ordinance...")).toBeNull();
    await click(exempted);
    expect(exempted).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Select ordinance...")).toBeInTheDocument();
  });

  it("zeroes and locks the amount when exempted, restores it when undone", async () => {
    const { amount, exempted } = await renderModal();
    fireEvent.change(amount, { target: { value: "250" } });
    await click(exempted);
    expect(amount).toHaveValue(0);
    expect(amount).toBeDisabled();
    await click(exempted);
    expect(amount).toHaveValue(250);
    expect(amount).toBeEnabled();
  });

  it("clears the chosen exemption when Exempted is turned off", async () => {
    const { exempted } = await renderModal();
    await click(exempted);
    await pickExemption();
    await click(exempted);
    await click(exempted);
    await save();
    // stale exemption must not pass the required check
    expect(Swal.fire).toHaveBeenCalled();
    expect(mockSubmit).not.toHaveBeenCalled();
  });

  it("blocks save when exempted without an exemption", async () => {
    const { exempted } = await renderModal();
    await click(exempted);
    await save();
    expect(Swal.fire).toHaveBeenCalledWith(
      expect.objectContaining({ icon: "warning" }),
    );
    expect(mockSubmit).not.toHaveBeenCalled();
  });

  it("submits a normal billed amount to check-attachments", async () => {
    const { amount } = await renderModal();
    fireEvent.change(amount, { target: { value: "500" } });
    fireEvent.change(screen.getByLabelText("Event Type"), {
      target: { value: "Concert" },
    });
    await save();
    const [req] = mockSubmit.mock.calls[0];
    expect(req.url).toBe("api/admin/check-attachments");
    expect(req.params).toEqual({
      special_permit_application_id: 42,
      billed_amount: 500,
      event_type: "Concert",
      exemption_id: null,
      admin: false,
    });
  });

  it("submits an exemption to approve/exemption with amount 0", async () => {
    const { amount, exempted } = await renderModal();
    fireEvent.change(amount, { target: { value: "500" } });
    await click(exempted);
    await pickExemption();
    await save();
    const [req] = mockSubmit.mock.calls[0];
    expect(req.url).toBe("api/admin/approve/exemption");
    expect(req.params).toMatchObject({
      billed_amount: 0,
      exemption_id: 7,
      admin: true,
    });
  });

  it("Cancel closes the modal", async () => {
    const { toggleModal } = await renderModal();
    await click(screen.getByRole("button", { name: "Cancel" }));
    expect(toggleModal).toHaveBeenCalledTimes(1);
  });
});

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Button,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Table,
  Badge,
  Form,
  Row,
  Col,
  Input,
  Label,
  FormGroup,
  InputGroup,
  InputGroupText,
} from "reactstrap";
import Select, { StylesConfig } from "react-select";
import { FieldArray, Formik } from "formik";
import axios from "axios";
import ImageViewer from "react-simple-image-viewer";
import useSubmit from "hooks/Common/useSubmit";
import Swal from "sweetalert2";

function AmountModal({
  openModal,
  toggleModal,
  toggleRefresh,
  applicationId,
  permitType,
}) {
  const handleSubmit = useSubmit();

  const formikRef = useRef(null);
  const [discountOption, setDiscountOptions] = useState([]);
  const [exempted, setExempted] = useState(false);
  // amount typed before toggling Exempted on, restored when toggled off
  const savedAmountRef = useRef("");
  useEffect(() => {
    if (openModal) {
      axios
        .get("api/admin/get/exempted-cases/admin", {
          params: { permit_type: permitType },
        })
        .then(
          (res) => {
            const options = res.data.map((options) => ({
              value: options.id,
              label: options.ordinance,
            }));
            // options.push({ value: "others", label: "Others" });
            setDiscountOptions(options);
          },
          (error) => {
            console.log(error);
          }
        );
    }
  }, [openModal]);
  const toggleResetExemption = () => {
    setExempted(!exempted);
  };
  const handleClose = () => {
    toggleModal();
    setExempted(false);
    if (
      formikRef.current &&
      typeof formikRef.current.resetForm === "function"
    ) {
      formikRef.current.resetForm();
    }
  };
  return (
    <React.Fragment>
      <Modal
        isOpen={openModal}
        toggle={handleClose}
        fade={true}
        backdrop="static"
        centered
        keyboard
        style={{ overflowY: "auto" }}
      >
        <ModalHeader toggle={handleClose} className="border-bottom-0 pb-0">
          <span
            style={{ fontWeight: 700, fontSize: "1.25rem", color: "#1e293b" }}
          >
            Enter Amount
          </span>
          <div
            className="text-muted"
            style={{ fontSize: "0.8rem", fontWeight: 400 }}
          >
            Set the billed amount or mark the application as exempted.
          </div>
        </ModalHeader>
        <ModalBody className="pt-3">
          <Formik
            innerRef={formikRef}
            initialValues={{
              amount: "",
              event_type: "",
              exemption_id: null,
            }}
            onSubmit={handleSubmit}
            enableReinitialize
          >
            {(props) => (
              <Form>
                <FormGroup>
                  <Label for="amount" className="fw-semibold mb-1">
                    Amount
                  </Label>
                  <InputGroup>
                    <InputGroupText>₱</InputGroupText>
                    <Input
                      id="amount"
                      name={`amount`}
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      disabled={exempted}
                      value={props.values.amount}
                      onChange={props.handleChange}
                      style={{ fontSize: "1.1rem", fontWeight: 600 }}
                    />
                  </InputGroup>
                  {exempted && (
                    <small className="text-muted">
                      Amount is set to 0 for exempted applications.
                    </small>
                  )}
                </FormGroup>
                {permitType === "event" && (
                  <FormGroup>
                    <Label for="event_type" className="fw-semibold mb-1">
                      Event Type
                    </Label>
                    <Input
                      id="event_type"
                      name={`event_type`}
                      type="text"
                      placeholder="e.g. Concert, Fiesta, Sports Event"
                      value={props.values.event_type}
                      onChange={props.handleChange}
                    />
                  </FormGroup>
                )}
                {!!discountOption && (
                  <div
                    className="rounded-3 p-3"
                    style={{
                      border: `1px solid ${exempted ? "#93c5fd" : "#e2e8f0"}`,
                      backgroundColor: exempted ? "#eff6ff" : "#f8fafc",
                      transition: "all .15s ease",
                    }}
                  >
                    {/* button instead of a native checkbox: mouse clicks on the
                        checkbox never reached it on the admin pages */}
                    <Button
                      id="exempted"
                      type="button"
                      role="checkbox"
                      aria-checked={exempted}
                      color={exempted ? "primary" : "light"}
                      className="d-flex align-items-center gap-2 fw-semibold"
                      onClick={() => {
                        const checked = !exempted;
                        setExempted(checked);
                        if (checked) {
                          savedAmountRef.current = props.values.amount;
                          props.setFieldValue("amount", 0);
                        } else {
                          props.setFieldValue("amount", savedAmountRef.current);
                          // select remounts empty, so drop the stale hidden value
                          props.setFieldValue("exemption_id", null);
                        }
                      }}
                    >
                      <i
                        className={`mdi ${
                          exempted
                            ? "mdi-checkbox-marked"
                            : "mdi-checkbox-blank-outline"
                        } font-size-18`}
                      />
                      Exempted
                    </Button>
                    {exempted && (
                      <div className="mt-3">
                        <Label className="fw-semibold mb-1">
                          Exemption <span className="text-danger">*</span>
                        </Label>
                        <Select
                          options={discountOption}
                          placeholder="Select ordinance..."
                          menuPortalTarget={document.body}
                          styles={{
                            menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                          }}
                          onChange={(selected) => {
                            props.setFieldValue("exemption_id", selected.value);
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </Form>
            )}
          </Formik>
        </ModalBody>
        <ModalFooter className="border-top-0 pt-0">
          <Button color="light" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            style={{
              backgroundColor: "#1a56db",
              borderColor: "#1a56db",
              fontWeight: "600",
              color: "white",
              minWidth: "90px",
            }}
            onClick={() => {
              const formik = formikRef.current?.values || {};
              if (exempted && !formik.exemption_id) {
                Swal.fire({
                  icon: "warning",
                  title: "Oops...",
                  text: "Exemption type is required when 'Exempted' is checked.",
                });
                return;
              }
              handleSubmit(
                {
                  url:
                    formik.exemption_id && exempted
                      ? "api/admin/approve/exemption"
                      : "api/admin/check-attachments",
                  message: {
                    title: "Are you sure you want to Proceed?",
                    failedTitle: "FAILED",
                    success: "Success!",
                    error: "unknown error occured",
                  },
                  params: {
                    special_permit_application_id: applicationId,
                    billed_amount: formik.amount,
                    event_type: formik.event_type,
                    exemption_id: exempted ? formik.exemption_id : null,
                    admin: exempted,
                  },
                },
                [],
                [
                  toggleRefresh,
                  () => {
                    toggleModal();
                    setExempted(false);
                    // if (
                    //   formikRef.current &&
                    //   typeof formikRef.current.resetForm === "function"
                    // ) {
                    //   formikRef.current.resetForm();
                    // }
                  },
                ]
              );
              // setExempted(false);
            }}
          >
            Save
          </Button>
        </ModalFooter>
      </Modal>
    </React.Fragment>
  );
}

export default AmountModal;

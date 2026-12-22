import BasicInputField from "components/Forms/BasicInputField";
import { FieldArray, Form, FormikProvider, useFormik } from "formik";
import React, { useCallback, useRef, useState } from "react";
import { Button, Col, Label, Modal, ModalBody, Row } from "reactstrap";

import Select from "react-select";
import useSubmit from "hooks/Common/useSubmit";
import * as Yup from "yup";
import { useSelector } from "react-redux";
import useGetImage from "hooks/Common/useGetImage";
import Viewer from "react-viewer";
import IdPictureModal from "./IdPictureModal";
import useImageCompressor from "hooks/Common/useImageCompressor";
import {
  PermitModalHeader,
  DocumentProgress,
  FormSection,
  DocumentList,
  DocumentRow,
  DeclarationBox,
  PermitModalFooter,
} from "./PermitForm";

const EMPTY_EMPLOYEE = {
  fname: "",
  mname: "",
  lname: "",
  suffix: "",
  birth_date: "",
  gender: "",
  address_line: "",
  date_hired: "",
  subdivision: "",
  barangay: "",
  city: "",
  province: "",
  contact_no: "",
  emergency_contact_name: "",
  emergency_contact_relationship: "",
  emergency_contact_number: "",
  id_picture: null,
  cedula: null,
  certificate_of_employment: null,
  training_certificate: null,
  no_cedula: false,
  citizenship: "",
  civil_status: "",
  place_of_birth: "",
  blood_type: "",
  height: "",
  weight: "",
  tin: "",
  occupation: "",
  monthly_salary: 0.0,
};

const DETAIL_FIELDS = [
  "fname",
  "lname",
  "occupation",
  "birth_date",
  "gender",
  "address_line",
  "contact_no",
  "emergency_contact_name",
  "emergency_contact_relationship",
  "emergency_contact_number",
];

export default function CompanyOccupationalPermitModal({
  isOpen,
  toggleModal,
}) {
  // { index, mode: "camera" | "upload", image? } while the ID picture window is open
  const [idPictureFor, setIdPictureFor] = useState(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [proceed, setIsProceed] = useState(false);
  const { getImageHandle, isFetching, currentImage } = useGetImage();

  const cedulaCompressor = useImageCompressor({
    maxSizeMB: 2,
    maxWidthOrHeight: 1920,
  });

  const certificateCompressor = useImageCompressor({
    maxSizeMB: 2,
    maxWidthOrHeight: 1920,
  });

  const trainingCompressor = useImageCompressor({
    maxSizeMB: 2,
    maxWidthOrHeight: 1920,
  });

  const fileInputRef = useRef([]);
  const handleSubmit = useSubmit();
  const genderOptions = [
    { value: "MALE", label: "Male" },
    { value: "FEMALE", label: "Female" },
    { value: "PREFER NOT TO SAY", label: "Prefer not to say" },
  ];

  const user = useSelector((state) => state.user);
  const isMasseur = user?.companyType === "NON-FOOD-MASSEUR";

  const toggleImageViewer = useCallback(() => {
    setIsViewerOpen((prev) => !prev);
  }, []);

  const onIdPictureDone = (image) => {
    validation.setFieldValue(`employees[${idPictureFor.index}].id_picture`, image);
    setIdPictureFor(null);
  };

  const handleClick = (index) => {
    if (!fileInputRef.current[index]) return;
    // reset so picking the same file again still fires onChange
    fileInputRef.current[index].value = "";
    fileInputRef.current[index].click();
  };

  const handleChange = (e, index) => {
    const file = e.target.files[0];
    if (!file) return;
    setIdPictureFor({
      index,
      mode: "upload",
      image: URL.createObjectURL(file),
    });
  };

  const getFormData = (object, form = new FormData(), namespace = "") => {
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        const formKey = namespace ? `${namespace}[${key}]` : key;
        const value = object[key];
        if (value instanceof File || value instanceof Blob) {
          form.append(formKey, value);
        } else if (Array.isArray(value)) {
          value.forEach((item, index) => {
            if (typeof item === "object" && item !== null) {
              getFormData(item, form, `${formKey}[${index}]`);
            } else {
              form.append(`${formKey}[${index}]`, item);
            }
          });
        } else if (typeof value === "object" && value !== null) {
          getFormData(value, form, formKey);
        } else {
          form.append(formKey, value ?? "");
        }
      }
    }
    return form;
  };

  const handleCedulaChange = async (e, index, props) => {
    const file = e.currentTarget.files[0];
    if (!file) return;
    if (file.type.startsWith("image")) {
      const compressed = await cedulaCompressor.handleImageChange(e, index);
      if (compressed) {
        props.setFieldValue(`employees[${index}].cedula`, compressed);
        props.setFieldTouched(`employees[${index}].cedula`, true, false);
      }
    } else {
      props.setFieldValue(`employees[${index}].cedula`, file);
      props.setFieldTouched(`employees[${index}].cedula`, true, false);
    }
  };

  const handleCertificateChange = async (e, index, props) => {
    const file = e.currentTarget.files[0];
    if (!file) return;
    if (file.type.startsWith("image")) {
      const compressed = await certificateCompressor.handleImageChange(
        e,
        index,
      );
      if (compressed) {
        props.setFieldValue(
          `employees[${index}].certificate_of_employment`,
          compressed,
        );
        props.setFieldTouched(
          `employees[${index}].certificate_of_employment`,
          true,
          false,
        );
      }
    } else {
      props.setFieldValue(
        `employees[${index}].certificate_of_employment`,
        file,
      );
      props.setFieldTouched(
        `employees[${index}].certificate_of_employment`,
        true,
        false,
      );
    }
  };

  const handleTrainingChange = async (e, index, props) => {
    const file = e.currentTarget.files[0];
    if (!file) return;
    if (file.type.startsWith("image")) {
      const compressed = await trainingCompressor.handleImageChange(e, index);
      if (compressed) {
        props.setFieldValue(
          `employees[${index}].training_certificate`,
          compressed,
        );
        props.setFieldTouched(
          `employees[${index}].training_certificate`,
          true,
          false,
        );
      }
    } else {
      props.setFieldValue(`employees[${index}].training_certificate`, file);
      props.setFieldTouched(
        `employees[${index}].training_certificate`,
        true,
        false,
      );
    }
  };

  const employeeSchema = Yup.object().shape({
    fname: Yup.string().required("First name is required"),
    lname: Yup.string().required("Last name is required"),
    birth_date: Yup.string().required("Birth date is required"),
    gender: Yup.string().required("Gender is required"),
    address_line: Yup.string().required("Home address is required"),
    contact_no: Yup.string().required("Contact number is required"),
    emergency_contact_name: Yup.string().required("Required"),
    emergency_contact_relationship: Yup.string().required("Required"),
    emergency_contact_number: Yup.string().required("Required"),
    occupation: Yup.string().required("Occupation is required"),
    no_cedula: Yup.boolean(),

    cedula: Yup.mixed().test(
      "cedula_required",
      "Cedula is required",
      function (value) {
        const { no_cedula } = this.parent;
        if (no_cedula) return true;
        return value instanceof File || value instanceof Blob;
      },
    ),

    certificate_of_employment: Yup.mixed().test(
      "certificate_required",
      "Certificate of Employment is required",
      function (value) {
        return value instanceof File || value instanceof Blob;
      },
    ),

    training_certificate: Yup.mixed().test(
      "training_cert_required",
      "Training certificate is required",
      function (value) {
        if (user?.companyType === "NON-FOOD-MASSEUR") {
          return value instanceof File || value instanceof Blob;
        }
        return true;
      },
    ),

    id_picture: Yup.mixed().test(
      "id_picture_required",
      "ID picture is required",
      function (value) {
        return value !== null && value !== "";
      },
    ),
  });

  const validationSchema = Yup.object().shape({
    employees: Yup.array()
      .of(employeeSchema)
      .min(1, "At least one employee is required"),
  });
  const validation = useFormik({
    enableReinitialize: true,
    validationSchema: validationSchema,
    initialValues: {
      employees: [{ ...EMPTY_EMPLOYEE }],
    },
    onSubmit: async (values) => {
      try {
        const request = getFormData(values);
        handleSubmit(
          {
            url: "api/client/company-occupational-permit-application",
            method: "POST",
            params: request,
            headers: { "Content-Type": "multipart/form-data" },
            message: {
              title: "Are you sure you want to submit?",
              failedTitle: "FAILED",
              success: "Success!",
              error: "Unknown error occurred",
            },
          },
          [],
          [
            // useSubmit returns nothing; toggleArray only runs on success
            () => {
              validation.resetForm();
              setIsProceed(false);
              cedulaCompressor.reset();
              certificateCompressor.reset();
              trainingCompressor.reset();
            },
            toggleModal,
          ],
        );
      } catch (error) {
        console.log(error);
      }
    },
  });

  const employees = validation.values.employees || [];
  const touchedAt = (index, field) =>
    validation.touched?.employees?.[index]?.[field];
  const errorAt = (index, field) =>
    validation.errors?.employees?.[index]?.[field];

  const docsFor = (employee) => [
    employee.id_picture,
    employee.no_cedula || employee.cedula,
    employee.certificate_of_employment,
    ...(isMasseur ? [employee.training_certificate] : []),
  ];
  const totalDocs = employees.reduce((n, e) => n + docsFor(e).length, 0);
  const uploadedDocs = employees.reduce(
    (n, e) => n + docsFor(e).filter(Boolean).length,
    0,
  );
  const missingDocs = totalDocs - uploadedDocs;
  const missingDetails = (e) =>
    DETAIL_FIELDS.filter((f) => !String(e[f] ?? "").trim()).length;
  const incompleteEmployees = employees.filter((e) => missingDetails(e) > 0)
    .length;
  const itemsLeft = (e) =>
    missingDetails(e) + docsFor(e).filter((d) => !d).length;
  const isCompressing =
    cedulaCompressor.isCompressing ||
    certificateCompressor.isCompressing ||
    trainingCompressor.isCompressing;

  const missing = [
    incompleteEmployees > 0 &&
      `details for ${incompleteEmployees} employee${incompleteEmployees > 1 ? "s" : ""}`,
    missingDocs > 0 &&
      `${missingDocs} document${missingDocs > 1 ? "s" : ""}`,
    !proceed && "the declaration",
  ].filter(Boolean);

  const field = (index, name, label, col, type = "text", required = false) => (
    <BasicInputField
      col={col}
      label={label}
      required={required}
      type={type}
      validation={validation}
      name={`employees[${index}].${name}`}
      value={employees[index]?.[name]}
      touched={touchedAt(index, name)}
      errors={errorAt(index, name)}
      placeholder={label}
    />
  );

  const docRow = (index, name, label, compressor, onChange) => (
    <DocumentRow
      label={label}
      file={employees[index]?.[name]}
      disabled={compressor.isCompressing}
      warning={compressor.errors[index]}
      error={touchedAt(index, name) && errorAt(index, name)}
      onSelect={(e) => onChange(e, index, validation)}
      onRemove={() => {
        compressor.removeImage(index);
        validation.setFieldValue(`employees[${index}].${name}`, null);
      }}
    />
  );

  return (
    <React.Fragment>
      {isViewerOpen && currentImage && isFetching === false && (
        <>
          <Viewer
            visible={isViewerOpen}
            onClose={toggleImageViewer}
            images={[{ src: currentImage, alt: "Attachment" }]}
            activeIndex={0}
            rotatable
            zoomable
            scalable
            attribute={false}
            zIndex={99999}
          />
        </>
      )}
      {idPictureFor && (
        <IdPictureModal
          isOpen
          toggle={() => setIdPictureFor(null)}
          initialMode={idPictureFor.mode}
          initialImage={idPictureFor.image}
          onDone={onIdPictureDone}
        />
      )}

      <Modal
        toggle={toggleModal}
        isOpen={isOpen}
        backdrop="static"
        scrollable
        className="modal-dialog-centered pf-dialog pf-dialog-wide"
        modalClassName="pf-modal"
      >
        <PermitModalHeader
          icon="mdi-briefcase-outline"
          eyebrow="Permit request"
          title="Occupational Permit"
          description="Add each employee with their details and documents. We'll review them before issuing the permits."
          toggle={toggleModal}
        />
        <FormikProvider value={validation}>
          <ModalBody>
            <Form onSubmit={validation.handleSubmit}>
              <DocumentProgress uploaded={uploadedDocs} total={totalDocs} />

              <FieldArray name="employees">
                {(fieldArrayHelper) => (
                  <>
                    {employees.map((employee, index) => (
                      <div className="pf-employee" key={index}>
                        <div className="pf-employee-head">
                          <span className="pf-employee-avatar">
                            {index + 1}
                          </span>
                          <div className="pf-employee-name">
                            <p className="pf-employee-title">
                              {[employee.fname, employee.lname]
                                .filter((s) => s?.trim())
                                .join(" ") || `Employee ${index + 1}`}
                            </p>
                            <span className="pf-employee-sub">
                              {employee.occupation?.trim() ||
                                "Occupation not set"}
                            </span>
                          </div>
                          {itemsLeft(employee) === 0 ? (
                            <span className="pf-chip is-done">
                              <i className="mdi mdi-check-circle"></i>
                              Complete
                            </span>
                          ) : (
                            <span className="pf-chip">
                              <i className="mdi mdi-alert-circle-outline"></i>
                              {itemsLeft(employee)} item
                              {itemsLeft(employee) > 1 ? "s" : ""} left
                            </span>
                          )}
                          <button
                            type="button"
                            className="pf-btn-icon"
                            aria-label={`Remove employee ${index + 1}`}
                            title="Remove employee"
                            disabled={employees.length === 1}
                            onClick={() => fieldArrayHelper.remove(index)}
                          >
                            <i className="mdi mdi-trash-can-outline"></i>
                          </button>
                        </div>

                        <FormSection title="Personal details" icon="mdi-account-outline">
                          <div className="pf-employee-personal">
                            <div className="pf-photo-col">
                              <div
                                className={`pf-photo${
                                  touchedAt(index, "id_picture") &&
                                  errorAt(index, "id_picture")
                                    ? " is-invalid"
                                    : ""
                                }`}
                              >
                                {employee.id_picture ? (
                                  <img src={employee.id_picture} alt="ID" />
                                ) : (
                                  <>
                                    <i className="mdi mdi-account-box-outline"></i>
                                    <span>ID picture</span>
                                  </>
                                )}
                              </div>
                              <div className="pf-photo-actions">
                                <button
                                  type="button"
                                  className="pf-btn-upload"
                                  title="Take photo"
                                  aria-label="Take photo"
                                  onClick={() =>
                                    setIdPictureFor({ index, mode: "camera" })
                                  }
                                >
                                  <i className="mdi mdi-camera"></i>
                                </button>
                                <button
                                  type="button"
                                  className="pf-btn-upload"
                                  onClick={() => handleClick(index)}
                                >
                                  <i className="mdi mdi-upload"></i>
                                  <span>Upload</span>
                                </button>
                              </div>
                              <input
                                type="file"
                                accept="image/*"
                                ref={(el) => (fileInputRef.current[index] = el)}
                                className="d-none"
                                onChange={(e) => handleChange(e, index)}
                              />
                              {touchedAt(index, "id_picture") &&
                                errorAt(index, "id_picture") && (
                                  <p className="pf-doc-feedback text-danger m-0">
                                    {errorAt(index, "id_picture")}
                                  </p>
                                )}
                            </div>
                            <Row className="flex-grow-1">
                              {field(index, "fname", "First name", 6, "text", true)}
                              {field(index, "mname", "Middle name", 6)}
                              {field(index, "lname", "Last name", 6, "text", true)}
                              {field(index, "suffix", "Suffix", 6)}
                              {field(index, "occupation", "Occupation", 6, "text", true)}
                              {field(index, "birth_date", "Date of birth", 6, "date", true)}
                              <Col md={6}>
                                <div className="mb-3">
                                  <Label className="form-label">
                                    Gender
                                    <span style={{ color: "red" }}>&nbsp;*</span>
                                  </Label>
                                  <Select
                                    placeholder="Select gender"
                                    options={genderOptions}
                                    value={
                                      genderOptions.find(
                                        (o) => o.value === employee.gender,
                                      ) || null
                                    }
                                    onChange={(selected) =>
                                      validation.setFieldValue(
                                        `employees[${index}].gender`,
                                        selected.value,
                                      )
                                    }
                                    onBlur={() =>
                                      validation.setFieldTouched(
                                        `employees[${index}].gender`,
                                        true,
                                      )
                                    }
                                    styles={{
                                      control: (base) => ({
                                        ...base,
                                        borderColor:
                                          touchedAt(index, "gender") &&
                                          errorAt(index, "gender")
                                            ? "#dc3545"
                                            : base.borderColor,
                                      }),
                                    }}
                                  />
                                  {touchedAt(index, "gender") &&
                                    errorAt(index, "gender") && (
                                      <div
                                        className="text-danger mt-1"
                                        style={{ fontSize: "11px" }}
                                      >
                                        {errorAt(index, "gender")}
                                      </div>
                                    )}
                                </div>
                              </Col>
                              {field(index, "contact_no", "Contact no.", 6, "text", true)}
                            </Row>
                          </div>
                        </FormSection>

                        <FormSection title="Home address" icon="mdi-home-outline">
                          <Row>
                            {field(index, "address_line", "House No. / Street / Purok", 12, "text", true)}
                            {field(index, "subdivision", "Subdivision", 6)}
                            {field(index, "barangay", "Barangay", 6)}
                            {field(index, "city", "City/Municipality", 6)}
                            {field(index, "province", "Province", 6)}
                          </Row>
                        </FormSection>

                        <FormSection title="Emergency contact" icon="mdi-phone-alert-outline">
                          <Row>
                            {field(index, "emergency_contact_name", "Full name", 12, "text", true)}
                            {field(index, "emergency_contact_relationship", "Relationship", 6, "text", true)}
                            {field(index, "emergency_contact_number", "Phone number", 6, "text", true)}
                          </Row>
                        </FormSection>

                        <FormSection
                          title="Documents"
                          icon="mdi-file-document-multiple-outline"
                          required
                          hint="PDF, JPG or PNG"
                        >
                          <DocumentList>
                            {docRow(index, "cedula", "Community Tax Certificate (Cedula)", cedulaCompressor, handleCedulaChange)}
                            {docRow(index, "certificate_of_employment", "Certificate of Employment", certificateCompressor, handleCertificateChange)}
                            {isMasseur &&
                              docRow(index, "training_certificate", "Training Certificate", trainingCompressor, handleTrainingChange)}
                          </DocumentList>
                        </FormSection>
                      </div>
                    ))}

                    <button
                      type="button"
                      className="pf-add"
                      onClick={() =>
                        fieldArrayHelper.push({ ...EMPTY_EMPLOYEE })
                      }
                    >
                      <span className="pf-add-icon">
                        <i className="mdi mdi-account-plus-outline"></i>
                      </span>
                      <span className="pf-add-text">
                        <strong>Add another employee</strong>
                        <span>
                          {employees.length} employee
                          {employees.length > 1 ? "s" : ""} added · each needs
                          their own details and documents
                        </span>
                      </span>
                    </button>
                  </>
                )}
              </FieldArray>
            </Form>

            <DeclarationBox checked={proceed} onChange={setIsProceed} />
          </ModalBody>
        </FormikProvider>
        <PermitModalFooter
          missing={missing}
          onCancel={toggleModal}
          submitDisabled={!proceed || isCompressing}
          submitLabel={isCompressing ? "Compressing..." : "Submit request"}
          onSubmit={async () => {
            const errors = await validation.validateForm();
            validation.setTouched({
              employees: employees.map(() => ({
                fname: true,
                lname: true,
                occupation: true,
                birth_date: true,
                gender: true,
                address_line: true,
                contact_no: true,
                emergency_contact_name: true,
                emergency_contact_relationship: true,
                emergency_contact_number: true,
                cedula: true,
                certificate_of_employment: true,
                training_certificate: true,
                id_picture: true,
              })),
            });

            if (Object.keys(errors).length === 0 && proceed) {
              validation.handleSubmit();
            }
          }}
        />
      </Modal>
    </React.Fragment>
  );
}

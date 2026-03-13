export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const dicom = msg.dicom || {};
  const callingAE = dicom.callingAE || "UNKNOWN";
  const sopClassUID = dicom.sopClassUID || "1.2.840.10008.5.1.4.1.1.2"; // CT Image Storage
  const sopInstanceUID = dicom.sopInstanceUID || `2.25.${ctx.messageId.replace(/-/g, "")}`;

  const imagingStudy: Record<string, unknown> = {
    resourceType: "ImagingStudy",
    status: "available",
    subject: {
      reference: `urn:uuid:${ctx.messageId}`,
    },
    started: new Date().toISOString(),
    modality: [
      {
        system: "http://dicom.nema.org/resources/ontology/DCM",
        code: "CT",
      },
    ],
    series: [
      {
        uid: sopInstanceUID,
        number: 1,
        modality: {
          system: "http://dicom.nema.org/resources/ontology/DCM",
          code: "CT",
        },
        instance: [
          {
            uid: sopInstanceUID,
            sopClass: {
              system: "urn:ietf:rfc:3986",
              code: sopClassUID,
            },
          },
        ],
      },
    ],
    meta: {
      extension: [
        {
          url: "http://intu.example.org/dicom-source",
          valueString: callingAE,
        },
      ],
    },
  };

  return {
    body: imagingStudy,
  };
}

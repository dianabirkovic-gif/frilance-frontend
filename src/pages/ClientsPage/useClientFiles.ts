import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { saveFile } from "../../utils/saveFile/saveFile";
import {
  clientFilesQueryKey,
  deleteClientFile,
  downloadClientFile,
  getClientFiles,
  uploadClientFile,
  type ClientFile,
} from "../../api/clients";

export function useClientFiles(clientId: string) {
  return useQuery({ queryKey: clientFilesQueryKey(clientId), queryFn: () => getClientFiles(clientId) });
}

export function useClientFileMutations(clientId: string) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: clientFilesQueryKey(clientId) });
  return {
    upload: useMutation({ mutationFn: (file: File) => uploadClientFile(clientId, file), onSuccess: refresh }),
    remove: useMutation({ mutationFn: (id: string) => deleteClientFile(clientId, id), onSuccess: refresh }),
    /** Fetches with the bearer token, then hands it over (download, or the share sheet in the app) — a plain link could not send the token. */
    download: useMutation({
      mutationFn: async (file: ClientFile) => {
        const blob = await downloadClientFile(clientId, file.id);
        await saveFile(blob, file.name);
      },
    }),
  };
}
